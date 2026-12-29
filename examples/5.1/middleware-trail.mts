// file: examples/5.1/middleware-trail.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { NextFunction, Request, Response } from "express";

const trail: string[] = [];
const note = (name: string) => (req: Request, _res: Response, next: NextFunction) => {
  trail.push(`${name} url=${req.url} base=${req.baseUrl} orig=${req.originalUrl}`);
  next();
};

const app = express();
app.use(note("A"));
app.get(
  "/x",
  note("B1"),
  (_req: Request, _res: Response, next: NextFunction) => {
    trail.push("B2 next('route')");
    next("route");
  },
  note("skipped"),
);
app.get("/x", (_req: Request, res: Response) => {
  trail.push("C answers");
  res.send("c");
});

const router = express.Router();
router.use(note("R"));
router.get("/y", (_req: Request, _res: Response, next: NextFunction) => {
  trail.push("R-get next('router')");
  next("router");
});
app.use("/m", router);
app.use("/m", (req: Request, res: Response) => {
  trail.push("M answers");
  res.send(`fallback sees ${req.url}`);
});

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;
try {
  for (const path of ["/x", "/m/y?q=1"]) {
    trail.length = 0;
    const res = await fetch(`http://127.0.0.1:${port}${path}`);
    console.log(path, "->", res.status, await res.text());
    for (const line of trail) console.log("  " + line);
  }
} finally {
  server.closeAllConnections();
  server.close();
  await once(server, "close");
}
