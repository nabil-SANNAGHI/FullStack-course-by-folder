// file: examples/5.1/exercises/ex-table/check-table.mjs
// Usage (repository root): node examples/5.1/exercises/ex-table/check-table.mjs
// Solution: SOLUTION=1, same command (checks examples/5.1/solutions/ex-table).
// No server is started: the routes are only registered.
import express from "express";
import { finish, load, test } from "../harness.mjs";

const { routeTable } = await load(import.meta.dirname, "route-table.mts");
const ok = (_req, res) => {
  res.end();
};
const lines = (router) => {
  try {
    return routeTable(router);
  } catch {
    return ["threw"];
  }
};
const orders = express.Router();
orders.route("/export").get(ok).all(ok);
orders.get("/:ref", ok);
const v1 = express.Router();
v1.use("/orders", orders);
v1.post("/login", ok);
const app = express();
app.use(express.json());
app.use("/v1", v1);
app.get("/health", ok);
app.put("/a", ok);

test("a flat router: one line per route, methods joined by commas",
  lines(express.Router().get("/health", ok)).join("|") === "GET,HEAD /health");
test("a method with no HEAD twin: POST alone",
  lines(express.Router().post("/login", ok)).join("|") === "POST /login");
test("the app: a mount line before its routes, every prefix in nested paths",
  lines(app.router).join("|") === ["mount /v1", "mount /v1/orders",
    "GET,*,HEAD /v1/orders/export", "GET,HEAD /v1/orders/:ref", "POST /v1/login",
    "GET,HEAD /health", "PUT /a"].join("|"));
test("express.json() adds no line",
  !lines(app.router).some((line) => line.includes("json")));
test("a router with no listRoutes: the single line `no listRoutes`",
  lines({ stack: [] }).join("|") === "no listRoutes");
test("the order of registration is the order of the lines",
  lines(express.Router().get("/b", ok).get("/a", ok)).join("|") ===
  "GET,HEAD /b|GET,HEAD /a");
finish("routeTable prints every route, nested mounts included",
  "routeTable: `mount <path>` for a router, `<METHODS> <path>` for a route");
