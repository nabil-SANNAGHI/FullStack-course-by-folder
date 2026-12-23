// file: examples/4.11/exercises/ex-steps/check-steps.mjs
// Usage (repository root): node examples/4.11/exercises/ex-steps/check-steps.mjs
// Solution: SOLUTION=1, same command (checks examples/4.11/solutions/ex-steps).
// A fake clock drives everything: nothing waits and nothing depends on speed.
import { finish, load, test } from "../harness.mjs";
import { fakeClock } from "./clock.mts";

const { runPerStep } = await load(import.meta.dirname, "per-step.mts");
const { showsOverrun } = await load(import.meta.dirname, "overrun-test.mts");
const hang = (name, log = []) => ({
  name,
  run: (signal) => new Promise((resolve) => {
    log.push(`${name} start, aborted ${signal.aborted}`);
    signal.addEventListener("abort", () => resolve(), { once: true });
  }),
});
const stuck = (name) => ({ name, run: () => new Promise(() => {}) });
const quick = (name, log = []) => ({ name, run: () => void log.push(`${name} start`) });
const boom = (name) => ({ name, run: () => { throw new Error("boom"); } });
const reject = (name) => ({ name, run: () => Promise.reject(new Error("no")) });
const drive = async (steps, perStepMs, ms, run = runPerStep) => {
  const clock = fakeClock();
  const report = run(steps, perStepMs, clock);
  await clock.advance(ms);
  return { clock, report: await report };
};
const names = (report) => report.results.map((r) => `${r.name}:${r.outcome}`).join(",");

// The reference with ONE budget for all steps (what Section 4.11.4 builds).
const runGlobal = async (steps, totalMs, clock) => {
  const began = clock.now();
  const all = new AbortController();
  const timer = clock.setTimer(() => all.abort(), totalMs);
  const expired = new Promise((resolve) =>
    all.signal.addEventListener("abort", () => resolve("timed out"), { once: true }));
  const results = [];
  for (const step of steps) {
    if (all.signal.aborted) {
      results.push({ name: step.name, outcome: "timed out" });
      continue;
    }
    const work = Promise.resolve(step.run(all.signal)).then(() => "done");
    const outcome = await Promise.race([work, expired]);
    const final = all.signal.aborted ? "timed out" : outcome;
    results.push({ name: step.name, outcome: final });
  }
  timer.clear();
  return { results, elapsedMs: clock.now() - began };
};
const parallel = async (steps, perStepMs, clock) => {
  const began = clock.now();
  const results = await Promise.all(steps.map(async (step) => {
    const budget = new AbortController();
    const timer = clock.setTimer(() => budget.abort(), perStepMs);
    const expired = new Promise((resolve) =>
      budget.signal.addEventListener("abort", resolve));
    await Promise.race([step.run(budget.signal), expired]);
    timer.clear();
    const outcome = budget.signal.aborted ? "timed out" : "done";
    return { name: step.name, outcome };
  }));
  return { results, elapsedMs: clock.now() - began };
};

{
  const steps = [quick("a"), hang("b"), boom("c"), reject("d")];
  const { report } = await drive(steps, 100, 500);
  test("outcomes in order: done, timed out, failed (throw), failed (reject)",
    names(report) === "a:done,b:timed out,c:failed,d:failed");
  test("only the step that hung used its budget: 100 ms in all",
    report.elapsedMs === 100);
}
{
  const log = [];
  const steps = [hang("a", log), hang("b", log), quick("c", log)];
  const { report } = await drive(steps, 100, 400);
  test("one step after another, each with a signal of its own that is not yet aborted",
    log.join("; ") === "a start, aborted false; b start, aborted false; c start");
  test("two hanging steps took 200 ms: the budgets add up",
    report.elapsedMs === 200);
}
{
  const { report } = await drive([stuck("a"), quick("b")], 100, 300);
  test("a step that ignores its signal is left behind: timed out, the next one runs",
    names(report) === "a:timed out,b:done" && report.elapsedMs === 100);
}
{
  const clock = fakeClock();
  const late = (ms) => ({ name: `t${ms}`, run: () =>
    new Promise((resolve) => clock.setTimer(resolve, ms)) });
  const report = runPerStep([late(99), late(101)], 100, clock);
  await clock.advance(400);
  test("a step ending at 99 ms is done; one needing 101 ms is timed out",
    names(await report) === "t99:done,t101:timed out");
}
{
  const { clock } = await drive([quick("a"), hang("b"), boom("c"), quick("d")], 100, 500);
  test("no timer of the runner is left running", clock.pending() === 0);
}
{
  const clock = fakeClock();
  const report = runPerStep([hang("a"), hang("b")], 100, clock);
  await clock.advance(99);
  const early = clock.now();
  await clock.advance(1);
  await clock.advance(100);
  const done = await report;
  test("nothing is cut before its budget: still running at 99 ms, over at 200 ms",
    early === 99 && done.elapsedMs === 200);
}
{
  const { report } = await drive([], 100, 10);
  test("no steps: no results, 0 ms",
    report.results.length === 0 && report.elapsedMs === 0);
}
test("your test: true for runPerStep at grace 1 000 and at 4 000",
  (await showsOverrun(runPerStep, 1_000)) === true &&
  (await showsOverrun(runPerStep, 4_000)) === true);
test("your test: false for one budget for all steps",
  (await showsOverrun(runGlobal, 1_000)) === false);
test("your test: false for steps run all at once, and for a runner that does nothing",
  (await showsOverrun(parallel, 1_000)) === false &&
  (await showsOverrun(async () => ({ results: [], elapsedMs: 0 }), 1_000)) === false);
finish("each step cut at its own budget, and the test that shows the overrun",
  "runPerStep: in order, a budget per step; showsOverrun: true only per step");
