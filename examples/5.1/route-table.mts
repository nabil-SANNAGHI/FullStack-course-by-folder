// file: examples/5.1/route-table.mts
import express from "express";
import type { Request, Response } from "express";

type Entry = { path: string | RegExp; methods?: string[]; router?: Lister };
type Lister = { stack: unknown[]; listRoutes?: () => Entry[] };

const ok = (_req: Request, res: Response) => {
  res.end();
};
const orders = express.Router();
orders.route("/export").get(ok).all(ok);
orders.get("/:ref", ok);
const v1 = express.Router();
v1.use("/orders", orders);
const app = express();
app.use(express.json());
app.use("/v1", v1);
app.get("/health", ok);

function walk(router: Lister, prefix = ""): string[] {
  if (typeof router.listRoutes !== "function") return [`${prefix}: no listRoutes`];
  return router.listRoutes().flatMap((entry) => {
    const path = prefix + String(entry.path);
    if (entry.router) return [`mount  ${path}`, ...walk(entry.router, path)];
    return [`${(entry.methods ?? []).join(",").padEnd(10)} ${path}`];
  });
}
console.log(walk(app.router).join("\n"));
