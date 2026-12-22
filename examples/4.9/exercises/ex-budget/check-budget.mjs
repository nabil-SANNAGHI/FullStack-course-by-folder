// file: examples/4.9/exercises/ex-budget/check-budget.mjs
// Usage (repository root): node examples/4.9/exercises/ex-budget/check-budget.mjs
// Solution: SOLUTION=1, same command (checks examples/4.9/solutions/ex-budget).
// A fake clock: the times are numbers passed in; nothing waits, nothing is spawned.
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-budget` : here;
const { createSlotPolicy } = await import(pathToFileURL(`${dir}/slot-policy.mts`).href);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};
const opts = { maxRestarts: 3, windowMs: 10_000, backoffMs: 10 };
const delays = (list) => list.map((d) => (d.action === "restart" ? d.delayMs : d.action));
const crash = (policy, slot, at) => policy.onExit(slot, at, false, 1);

{
  const p = createSlotPolicy(opts);
  const got = [0, 100, 200, 300].map((at) => crash(p, 0, at));
  test("a slot may crash three times: delays 10, 20, 40, then give-up",
    delays(got).join() === "10,20,40,give-up" && got[3].reason === "crash loop");
  const other = [310, 320].map((at) => crash(p, 1, at));
  test("another slot still has its whole budget", delays(other).join() === "10,20");
}
{
  const p = createSlotPolicy(opts);
  for (const at of [0, 100, 200, 300]) crash(p, 0, at);
  const late = crash(p, 0, 1_000_000);
  test("a slot that gave up stays down, even after the window",
    late.action === "give-up" && late.reason === "crash loop");
  test("a slot that gave up reports a planned exit as leave",
    p.onExit(0, 1_000_001, true, null).action === "leave");
}
{
  const p = createSlotPolicy(opts);
  for (const at of [0, 100, 200]) crash(p, 0, at);
  const after = crash(p, 0, 20_000);
  test("crashes older than the window are forgotten", after.action === "restart" &&
    after.delayMs === 10);
}
{
  const p = createSlotPolicy(opts);
  const config = p.onExit(2, 0, false, 2);
  test("exit code 2 gives up that slot at once, as invalid configuration",
    config.action === "give-up" && config.reason === "invalid configuration");
  test("and the other slots go on", crash(p, 3, 5).action === "restart");
  test("a planned exit is left alone", p.onExit(4, 6, true, null).action === "leave");
  const l = p.onExit(4, 7, false, 1);
  test("a planned exit uses no budget", l.action === "restart" && l.delayMs === 10);
}
{
  const p = createSlotPolicy(opts);
  const a = createSlotPolicy(opts);
  for (const at of [0, 1, 2, 3]) crash(p, 0, at);
  test("two policies do not share state", crash(a, 0, 4).action === "restart");
}

if (ok) console.log("PASS: a budget per slot, give-up sticks, others keep running");
else {
  console.log("FAIL: one createRestartPolicy per slot; remember a slot that gave up");
  process.exitCode = 1;
}
