// file: examples/5.1/clinic-stack.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { NextFunction, Request, RequestHandler, Response } from "express";

type Lister = { listRoutes?: () => { path: string | RegExp; methods?: string[] }[] };

function traced(name: string, fn: RequestHandler): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    console.log("    enter", name);
    fn(req, res, next);
  };
}
const byRef = traced("byRef", (req, res) => {
  res.json({ handler: "byRef", ref: req.params["ref"] });
});
const exportAll = traced("exportAll", (_req, res) => {
  res.json({ handler: "exportAll" });
});
const forgot = traced("forgot", () => {
  // neither answers nor calls next()
});
const answers = traced("answers", (_req, res) => {
  res.json({ handler: "answers" });
});

function makeApp(fixed: boolean) {
  const app = express();
  if (fixed) app.get("/orders/export", exportAll);
  app.get("/orders/:ref", byRef);
  if (!fixed) app.get("/orders/export", exportAll);
  app.get("/hang", fixed ? answers : forgot);
  return app;
}

for (const fixed of [false, true]) {
  const app = makeApp(fixed);
  const lister = app.router as unknown as Lister;
  console.log(fixed ? "fixed" : "broken");
  for (const entry of lister.listRoutes?.() ?? []) {
    console.log("  route", (entry.methods ?? []).join(","), String(entry.path));
  }
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  try {
    for (const path of ["/orders/export", "/hang"]) {
      console.log("  GET", path);
      try {
        const res = await fetch(`http://127.0.0.1:${port}${path}`, {
          signal: AbortSignal.timeout(300),
        });
        console.log("    ->", res.status, await res.text());
      } catch (error) {
        console.log("    ->", (error as Error).name, "after 300 ms");
      }
    }
  } finally {
    server.closeAllConnections();
    server.close();
    await once(server, "close");
  }
}
