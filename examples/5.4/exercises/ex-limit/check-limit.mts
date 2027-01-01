// file: examples/5.4/exercises/ex-limit/check-limit.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-limit.
import { finish, load, send, test, using } from "../harness.mts";

type Exercise = typeof import("./limit.mts");
const { Orders, inputs, answers, choice, why } =
  await load<Exercise>(import.meta.dirname, "limit.mjs");

const shown = async (base: string, route: string, input: string): Promise<string> => {
  const query = input === "" ? "" : `?limit=${input}`;
  const res = await send(`${base}/orders/${route}${query}`);
  const limit = (JSON.parse(res.text) as { limit?: number }).limit;
  return res.status === 200 ? `200:${limit}` : String(res.status);
};

await test("the six predictions for ParseIntPipe + DefaultValuePipe", () =>
  using([Orders], async (base) => {
    for (const input of inputs) {
      if (answers[input]?.pipe !== await shown(base, "pipe", input)) return false;
    }
    return inputs.length === 6;
  }));
await test("the six predictions for the Zod limit", () =>
  using([Orders], async (base) => {
    for (const input of inputs) {
      if (answers[input]?.schema !== await shown(base, "schema", input)) return false;
    }
    return true;
  }));
await test("the schema route accepts 1 and 100 and refuses 0 and 101 (the range)", () =>
  using([Orders], async (base) => {
    const got = [];
    for (const input of ["1", "100", "0", "101"]) {
      got.push(await shown(base, "schema", input));
    }
    return got.join(" ") === "200:1 200:100 400 400";
  }));
await test("the choice is the schema route", () => Promise.resolve(choice === "schema"));
await test("the justification is written (at least 40 characters)", () =>
  Promise.resolve(why.length >= 40));
finish(
  "twelve predictions run; the schema route enforces the range",
  "ex-limit: predict the twelve answers, then choose a route and say why",
);
