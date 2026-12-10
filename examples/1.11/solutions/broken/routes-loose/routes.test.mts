// file: examples/1.11/solutions/ex-route-table/routes.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { defineRoutes, menu } from "./routes.mts";

type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

const routes = defineRoutes({ home: "/", orders: "/orders" });

test("menu keeps the names and the active one", () => {
  assert.deepEqual(menu(["home", "orders"], "orders"), {
    names: ["home", "orders"],
    active: "orders",
  });
});

test("type tests: names and paths are literal types", () => {
  const home: Equal<typeof routes.home, "/"> = true;
  const bar = menu(["home", "orders"], "orders");
  const active: Equal<typeof bar.active, "home" | "orders"> = true;
  // @ts-expect-error "ordrs" is not a route name
  const missing = routes.ordrs;
  // @ts-expect-error the active name must be in the list
  const typo = menu(["home", "orders"], "hme");
  assert.equal([home, active, missing, typo].length, 4);
});
