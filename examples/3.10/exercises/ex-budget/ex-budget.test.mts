// file: examples/3.10/exercises/ex-budget/ex-budget.test.mts
// Needs a running `next start` of examples/3.10/perf-app: BASE is its URL and APP its
// folder (run-all.sh sets both). Your file: node --test <this file>
// Solution: SOLUTION=1 node --test <this file>
import assert from "node:assert/strict";
import { test } from "node:test";

const target = process.env["SOLUTION"] === "1" ? "../../solutions/ex-budget" : ".";
const { routeBytes, withinBudget } = (await import(
  `${target}/ex-budget.mts`
)) as typeof import("./ex-budget.mts");

const BASE = process.env["BASE"] ?? "http://localhost:3499";
const APP = process.env["APP"] ?? "examples/3.10/perf-app";
const CART_BUDGET = 600_000;

test("the /cart route ships real script files", async () => {
  assert.ok((await routeBytes(BASE, "/cart", APP)) > 100_000);
});

test("withinBudget accepts the limit itself and refuses one byte less", () => {
  assert.equal(withinBudget(500, 500), true);
  assert.equal(withinBudget(500, 499), false);
});

test(`the /cart route stays within ${CART_BUDGET} bytes`, async () => {
  const bytes = await routeBytes(BASE, "/cart", APP);
  assert.equal(withinBudget(bytes, CART_BUDGET), true, `${bytes} bytes`);
});
