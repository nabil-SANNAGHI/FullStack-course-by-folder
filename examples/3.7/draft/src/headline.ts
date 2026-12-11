// file: examples/3.7/draft/src/headline.ts
import { cacheLife } from "next/cache";

let runs = 0;

export async function readHeadline(): Promise<string> {
  "use cache";
  cacheLife("minutes");
  runs += 1;
  console.log(`HEADLINE-EXECUTED pid ${process.pid} run ${runs}`);
  return `pid ${process.pid} run ${runs}`;
}
