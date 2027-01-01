// file: examples/5.10/exercises/ex-split/check-split.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-split.
import { finish, load, test } from "../harness.mts";

type Exercise = typeof import("./split.mts");
const { split } = await load<Exercise>(import.meta.dirname, "split.mts");

const STACK = "Error: no\n    at pay (o:1:1)";
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

await test("one string is the context", () =>
  same(split(["Shop"]), { context: "Shop", values: [] }));

await test("no parameters: nothing", () => {
  const got = split([]);
  return got.context === undefined && got.stack === undefined && got.values.length === 0;
});

await test("two strings: the stack, then the context", () =>
  same(split([STACK, "Shop"]), { context: "Shop", stack: STACK, values: [] }));

await test("a lone string that holds a stack is the stack", () => {
  const got = split([STACK]);
  return got.context === undefined && got.stack === STACK && got.values.length === 0;
});

await test("a string before the context is the stack, whatever it says", () =>
  same(split(["note", "Shop"]), { context: "Shop", stack: "note", values: [] }));

await test("three strings: the last two count", () => {
  const got = split(["first", STACK, "Shop"]);
  return got.context === "Shop" && got.stack === STACK && got.values.length === 0;
});

await test("objects and numbers are values, in order, around the strings", () => {
  const got = split([1, { a: 2 }, STACK, null, "Shop"]);
  return same(got.values, [1, { a: 2 }, null]) && got.context === "Shop"
    && got.stack === STACK;
});

await test("values only: no context, no stack", () => {
  const got = split([{ a: 1 }]);
  return got.context === undefined && got.stack === undefined && got.values.length === 1;
});

await test("a lone string with a newline but no stack shape is a context", () => {
  const got = split(["two\nlines"]);
  return got.context === "two\nlines" && got.stack === undefined;
});

await test("a lone string is a stack only if it has the shape of one", () =>
  ["look at this", "x\nat y", "line\n  attempt 2"].every((text) => {
    const got = split([text]);
    return got.context === text && got.stack === undefined;
  }));

await test("undefined is a value too", () => {
  const got = split([undefined, "Shop"]);
  return got.values.length === 1 && got.values[0] === undefined && got.context === "Shop";
});

await test("the parameters are not changed", () => {
  const params: unknown[] = [{ a: 1 }, STACK, "Shop"];
  split(params);
  return params.length === 3 && typeof params[1] === "string" && params[2] === "Shop";
});

finish("context, stack and values, each in its place",
  "ex-split: the context, the stack and the values of a log call");
