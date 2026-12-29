// Probe 15: a route table read from app.router.stack (Layer.rawPath, Layer.route, Route.methods).
import express from "express";
const app = express();
const orders = express.Router({ strict: true, caseSensitive: true });
orders.route("/export").get(function exportOrders() {}).all(function notAllowed() {});
orders.route("/:ref").get(function getOrder() {});
const v1 = express.Router(); v1.use("/orders", orders);
app.use(express.json());
app.use("/v1", v1);
app.get("/health", function health() {});
function table(stack, prefix = "") {
  const rows = [];
  for (const layer of stack) {
    if (layer.route) rows.push(`${Object.keys(layer.route.methods).join(",").toUpperCase().padEnd(10)} ${prefix}${layer.route.path}  [${layer.route.stack.map((l) => l.name).join(" > ")}]`);
    else if (layer.handle.stack) rows.push(...table(layer.handle.stack, prefix + (layer.rawPath ?? "").replace(/\/$/, "")));
    else rows.push(`USE        ${prefix}${layer.rawPath ?? "/"}  [${layer.name}]`);
  }
  return rows;
}
console.log(table(app.router.stack).join("\n"));
const l = app.router.stack[1];
console.log("mounted layer rawPath:", l.rawPath, "| slash:", l.slash, "| matchers:", l.matchers.length, "| name:", l.name);
console.log("matches /v1/orders/x:", JSON.stringify(l.match("/v1/orders/x")), "| matches /nope:", l.match("/nope"));
console.log("orders.strict/caseSensitive:", orders.strict, orders.caseSensitive, "mergeParams:", orders.mergeParams);
console.log("express exports:", Object.keys(express).sort().join(", "));
console.log("--- router.listRoutes() (router 2.3.0, documented in its README):");
const show = (list, pad = "") => list.forEach((e) => { console.log(`${pad}${e.path}  methods=${e.methods ? e.methods.join(",") : "-"}`); if (e.router?.listRoutes) show(e.router.listRoutes(), pad + "  "); });
show(app.router.listRoutes());
