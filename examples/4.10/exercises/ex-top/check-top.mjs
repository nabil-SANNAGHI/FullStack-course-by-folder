// file: examples/4.10/exercises/ex-top/check-top.mjs
// Usage (repository root): node examples/4.10/exercises/ex-top/check-top.mjs
// Solution: SOLUTION=1, same command (checks examples/4.10/solutions/ex-top).
import { finish, load, test } from "../harness.mjs";

const { topConstructors } = await load(import.meta.dirname, "top.mts");
const row = (name, count, shallow, retained) => ({ name, count, shallow, retained });
const summary = [
  row("(string)", 9_000, 900_000, 900_000),
  row("Quote", 500, 40_000, 640_000),
  row("Order", 100, 8_000, 640_000),
  row("Map", 3, 300, 2_000_000),
  row("Buffer", 20, 2_000, 640_000),
  row("Tiny", 1, 10, 5),
];
const names = (rows) => rows.map((r) => r.name).join(",");

test("sorted by retained size, largest first",
  names(topConstructors(summary, 6)).startsWith("Map,(string),"));
test("equal retained sizes are in name order: Buffer, Order, Quote",
  names(topConstructors(summary, 6)) === "Map,(string),Buffer,Order,Quote,Tiny");
test("only the first n rows come back",
  names(topConstructors(summary, 2)) === "Map,(string)" &&
  topConstructors(summary, 0).length === 0);
test("n larger than the table gives the whole table",
  topConstructors(summary, 50).length === summary.length);
test("shallow size is not the key: Quote beats Order only by name",
  names(topConstructors(summary, 6).slice(2, 5)) === "Buffer,Order,Quote");
test("a new array, the same row objects, the input unchanged", (() => {
  const before = names(summary);
  const top = topConstructors(summary, 6);
  return top !== summary && names(summary) === before && top[0] === summary[3];
})());
test("an empty table gives an empty array", topConstructors([], 3).length === 0);
test("two rows of one name and size keep their order", (() => {
  const twins = [row("T", 1, 1, 5), row("T", 2, 1, 5), row("A", 3, 1, 5)];
  return topConstructors(twins, 3).map((r) => r.count).join() === "3,1,2";
})());
finish("by retained size, then by name; n rows; the input is not changed",
  "topConstructors: sort by retained size (largest first), then by name");
