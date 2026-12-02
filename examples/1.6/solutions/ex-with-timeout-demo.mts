// file: examples/1.6/solutions/ex-with-timeout-demo.mts
// Real timers: work answers after 20 ms, the limit is a minute. Because withTimeout
// clears its timer, nothing is left queued and the process ends right after printing.
import { withTimeout } from "./ex-with-timeout.mts";

const work = new Promise<number>((resolve) => setTimeout(() => resolve(7), 20));

async function main(): Promise<void> {
  console.log("result:", await withTimeout(work, 60_000));
  console.log("no timer left: the script ends now, not in a minute");
}

main();
