// file: examples/5.7/exercises/ex-break/check-break.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-break.
import type {
  OrderRepository,
} from "../../../../acme-orders/api-nest/src/data/order-repository.mts";
import {
  UnitRepository,
} from "../../../../acme-orders/api-nest/src/data/transaction.mts";
import { finish, load, test } from "../harness.mts";
import { suite } from "./suite.mts";
import type { Make } from "./suite.mts";

type Exercise = typeof import("./break.mts");
const { broken } = await load<Exercise>(import.meta.dirname, "break.mjs");

// the correct repository is the live one: UnitRepository of acme-orders
const correct: Make = (adapter, current): OrderRepository =>
  new UnitRepository(adapter, current);

// A test that throws counts as dead.
async function dead(make: Make): Promise<string[]> {
  const names: string[] = [];
  for (const [name, run] of Object.entries(suite)) {
    const alive = await run(make).catch(() => false);
    if (!alive) names.push(name);
  }
  return names;
}
const killed = await dead(broken);

await test("the live UnitRepository passes all five tests", async () =>
  (await dead(correct)).length === 0);
await test("the broken repository makes at least one test fail", async () =>
  killed.length >= 1);
await test("exactly one test fails; the other four still pass", async () =>
  killed.length === 1);
await test("the one that fails is the late write", async () =>
  killed[0] === "a write after the unit ended is refused");
console.log(`the test that dies: ${killed.join(", ") || "none"}`);
finish(
  `the dropped check fails one test only (${killed.join(", ")})`,
  "ex-break: change the copy so that only the late-write test fails",
);
