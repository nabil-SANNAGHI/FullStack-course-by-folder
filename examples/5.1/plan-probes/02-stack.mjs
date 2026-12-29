// Probe 2: the router's stack, Layer and Route.
import express from "express";
const app = express();
function logger(req, res, next) { next(); }
app.use(logger);
app.use("/api", express.json());
const r = express.Router();
r.get("/orders/:ref", function getOrder(req, res) { res.end(); });
r.route("/orders").post(function create(req, res) { res.end(); }).all(function nope(req, res) { res.end(); });
app.use("/v1", r);
app.get("/health", function health(req, res) { res.end(); });
const show = (stack, pad = "") => stack.forEach((l, i) => {
  console.log(`${pad}${i} name=${l.name} route=${l.route ? l.route.path : "-"} methods=${l.route ? JSON.stringify(Object.keys(l.route.methods ?? {})) : "-"} keys=${Object.keys(l).join(",")}`);
  if (l.route) l.route.stack.forEach((rl) => console.log(`${pad}   route-layer name=${rl.name} method=${rl.method}`));
});
console.log("app.router === app.router:", app.router === app.router, "ctor:", app.router.constructor.name);
show(app.router.stack);
console.log("--- inner router r.stack");
show(r.stack);
