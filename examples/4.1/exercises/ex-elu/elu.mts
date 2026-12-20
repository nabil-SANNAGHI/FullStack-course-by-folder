// file: examples/4.1/exercises/ex-elu/elu.mts
// (add `import { setTimeout as sleep } from "node:timers/promises"` where you need it)
// TODO 1: give each workload below a body that lasts about 500 ms.
// TODO 2: run the check, then write the three names in ranking.txt, lowest
// utilization first, one per line.
import { performance } from "node:perf_hooks";

const NOT_DONE = (): never => {
  throw new Error("TODO");
};

// One 500 ms sleep.
async function sleeping(): Promise<void> {
  NOT_DONE();
}

// Hold the thread for 500 ms (Section 4.1.8 showed how).
async function spinning(): Promise<void> {
  NOT_DONE();
}

// Await a 20 ms timer, again and again, for 500 ms.
async function timerLoop(): Promise<void> {
  NOT_DONE();
}

async function utilizationOf(work: () => Promise<void>): Promise<number> {
  const before = performance.eventLoopUtilization();
  await work();
  return performance.eventLoopUtilization(before).utilization;
}

for (const [name, work] of [["sleeping", sleeping], ["spinning", spinning],
  ["timerLoop", timerLoop]] as const) {
  console.log(`${name}: ${(await utilizationOf(work)).toFixed(4)}`);
}
