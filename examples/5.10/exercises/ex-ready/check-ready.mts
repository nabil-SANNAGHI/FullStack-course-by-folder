// file: examples/5.10/exercises/ex-ready/check-ready.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-ready.
import { finish, load, test } from "../harness.mts";

type Exercise = typeof import("./readiness.mts");
const { combine, indicate } = await load<Exercise>(import.meta.dirname, "readiness.mts");

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const ready = { state: "ready", reasons: [] };
const broken = { state: "ready", reasons: ["data directory"] };

await test("no reasons: up, with the state", () =>
  same(indicate("readiness", ready), { readiness: { state: "ready", status: "up" } }));

await test("reasons: down, with the state and the reasons", () =>
  same(indicate("readiness", broken), {
    readiness: { state: "ready", reasons: ["data directory"], status: "down" },
  }));

await test("the key is the one given", () =>
  Object.keys(indicate("queue", ready)).join() === "queue");

await test("the reasons are a copy", () => {
  const reasons = ["a"];
  const result = indicate("r", { state: "draining", reasons });
  reasons.push("b");
  return same(result["r"]?.["reasons"], ["a"]);
});

await test("one up indicator: ok, 200, in info", () => {
  const got = combine([indicate("readiness", ready)]);
  return got.code === 200 && got.body.status === "ok"
    && same(got.body.info, { readiness: { state: "ready", status: "up" } })
    && same(got.body.error, {});
});

await test("one down indicator: error, 503, in error", () => {
  const got = combine([indicate("readiness", broken)]);
  return got.code === 503 && got.body.status === "error" && same(got.body.info, {})
    && same(got.body.error, {
      readiness: { state: "ready", reasons: ["data directory"], status: "down" },
    });
});

await test("a mix: each in its place, and one down is enough", () => {
  const got = combine(
    [indicate("a", ready), indicate("b", broken), indicate("c", ready)]);
  return got.code === 503 && got.body.status === "error"
    && Object.keys(got.body.info).join() === "a,c"
    && Object.keys(got.body.error).join() === "b";
});

await test("no indicators: ok, 200, nothing", () => {
  const got = combine([]);
  return got.code === 200 && got.body.status === "ok" && same(got.body.info, {})
    && same(got.body.error, {});
});

await test("a status that is not 'up' counts as down", () => {
  const got = combine([{ odd: { status: "unknown" } }]);
  return got.code === 503 && Object.keys(got.body.error).join() === "odd";
});

finish("one snapshot, one indicator, one answer: 200 or 503",
  "ex-ready: the indicator of a snapshot and the answer over indicators");
