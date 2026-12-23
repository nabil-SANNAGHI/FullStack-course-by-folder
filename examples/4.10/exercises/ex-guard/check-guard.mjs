// file: examples/4.10/exercises/ex-guard/check-guard.mjs
// Usage (repository root): node examples/4.10/exercises/ex-guard/check-guard.mjs
// Solution: SOLUTION=1, same command (checks examples/4.10/solutions/ex-guard).
import { queryObjects } from "node:v8";
import { finish, load, test } from "../harness.mjs";

// queryObjects prints an ExperimentalWarning on Node.js 26.14.0 (Section 4.10.8); the
// default printer is removed so the check's own lines are all that is shown.
process.removeAllListeners("warning");
const { leakGuard } = await load(import.meta.dirname, "guard.mts");
// The fixtures are the ones in the exercise folder for both modes: one class only.
const { Record, leaky, fixed } = await import("./fixtures.mts");
const live = () => queryObjects(Record, { format: "count" });

const bad = leakGuard(leaky, { calls: 500, maxLive: 10, cls: Record });
test("a leaky handler: 500 calls leave 500 live, ok is false",
  bad.live === 500 && bad.ok === false);
const good = leakGuard(fixed, { calls: 500, maxLive: 10, cls: Record });
test("a fixed handler: 10 live, ok is true", good.live === 10 && good.ok === true);
test("the bound is inclusive: maxLive 10 is ok, 9 is not",
  leakGuard(fixed, { calls: 500, maxLive: 10, cls: Record }).ok === true &&
  leakGuard(fixed, { calls: 500, maxLive: 9, cls: Record }).ok === false);
test("the work function gets i = 0, 1, 2 ...", (() => {
  const seen = [];
  leakGuard(() => (i) => void seen.push(i), { calls: 4, maxLive: 0, cls: Record });
  return seen.join() === "0,1,2,3";
})());
test("makeWork is called once, work `calls` times", (() => {
  let made = 0;
  let called = 0;
  leakGuard(() => (made++, () => void called++), { calls: 7, maxLive: 0, cls: Record });
  return made === 1 && called === 7;
})());
test("it counts the class it is given, not another", (() => {
  class Other {}
  const result = leakGuard(leaky, { calls: 50, maxLive: 0, cls: Other });
  return result.live === 0 && result.ok === true;
})());
test("after the guard returns, nothing of the fixture is held",
  (() => leakGuard(leaky, { calls: 100, maxLive: 0, cls: Record }).ok === false &&
    live() === 0)());
finish("a leaky and a fixed handler told apart by live count",
  "leakGuard: run the work, then queryObjects(cls, { format: \"count\" })");
