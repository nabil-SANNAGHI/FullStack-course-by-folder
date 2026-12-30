// file: examples/5.6/exercises/ex-break/check-break.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-break.
import { finish, load, test } from "../harness.mts";

type Exercise = typeof import("./break.mts");
const { broken, correct, suite } = await load<Exercise>(import.meta.dirname, "break.mjs");

// A test that throws counts as dead.
const passes = (run: (repo: ReturnType<typeof correct>) => boolean,
  make: typeof correct): boolean => {
  try {
    return run(make(new Map()));
  } catch {
    return false;
  }
};
const dead = (make: typeof correct): string[] => Object.entries(suite)
  .filter(([, run]) => !passes(run, make)).map(([name]) => name);
const killed = dead(broken);

await test("the correct wrapper passes all four tests", async () =>
  dead(correct).length === 0);
await test("the broken wrapper makes at least one test fail", async () =>
  killed.length >= 1);
await test("exactly one test fails; the other three still pass", async () =>
  killed.length === 1);
await test("the broken wrapper still stores and reads (put, then get, one tenant)",
  async () => {
    const repo = broken(new Map());
    const { as } = await load<Exercise>(import.meta.dirname, "break.mjs");
    as("t-acme", () => repo.put("PO-9", "n"));
    return as("t-acme", () => repo.get("PO-9")) === "n";
  });
await test("with no tenant in the box the broken wrapper fails closed", async () => {
  try {
    broken(new Map()).put("PO-9", "n");
    return false;
  } catch (error) {
    return (error as Error).message === "no tenant resolved: fail closed";
  }
});
console.log(`the test that dies: ${killed.join(", ") || "none"}`);
finish(
  `the leak is found by one test only (${killed.join(", ")})`,
  "ex-break: change broken() so that exactly one of the four tests fails",
);
