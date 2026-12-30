// file: examples/5.3/exercises/ex-scopes/check-scopes.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-scopes.
import { Scope } from "@nestjs/common";
import { finish, load, test } from "../harness.mts";

type Exercise = typeof import("./scopes.mts");
const { measure } = await load<Exercise>(import.meta.dirname, "scopes.mjs");

const same = (got: object, want: object): boolean =>
  JSON.stringify(got) === JSON.stringify(want);

await test("DEFAULT: one provider and one controller, five requests", async () =>
  same(await measure(Scope.DEFAULT, 5), { provider: 1, controller: 1 }));
await test("REQUEST: both are built per request (5 requests: 5 and 5)", async () =>
  same(await measure(Scope.REQUEST, 5), { provider: 5, controller: 5 }));
await test("REQUEST again with 2 requests: 2 and 2 (a counted run, not a constant)",
  async () => same(await measure(Scope.REQUEST, 2), { provider: 2, controller: 2 }));
await test("TRANSIENT: one per consumer, built at boot (1 and 1)", async () =>
  same(await measure(Scope.TRANSIENT, 5), { provider: 1, controller: 1 }));
finish(
  "REQUEST bubbles up to the controller; TRANSIENT does not",
  "ex-scopes: measure(scope, requests) counts the constructions",
);
