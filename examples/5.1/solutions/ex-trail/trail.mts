// file: examples/5.1/solutions/ex-trail/trail.mts
// Solution of exercise 1 (Section 5.1.4): the trail of GET /m/x. G3 and S2 never run:
// next("route") skips the rest of that route, next("router") leaves the router.
import express from "express";
import type { NextFunction, Request, Response } from "express";

export const prediction = ["A", "M", "G1", "G2", "H", "S1", "Z"];

export function buildApp(trail: string[]): express.Express {
  const mark = (name: string, leave?: "route" | "router") =>
    (_req: Request, _res: Response, next: NextFunction): void => {
      trail.push(name);
      if (leave === undefined) next();
      else next(leave);
    };
  const app = express();
  app.use(mark("A"));
  app.use("/m", mark("M"));
  app.get("/m/x", mark("G1"), mark("G2", "route"), mark("G3"));
  app.get("/m/x", mark("H"));
  const sub = express.Router();
  sub.use(mark("S1", "router"));
  sub.get("/x", mark("S2"));
  app.use("/m", sub);
  app.use(mark("Z"), (_req, res) => {
    res.end();
  });
  return app;
}
