// file: examples/5.1/exercises/ex-trail/trail.mts
// Exercise 1 (Section 5.1.4): predict, then run. Each layer below pushes its name on
// `trail` and calls next(); G2 calls next("route") and S1 calls next("router"). Fill
// `prediction` with the names, in order, that GET /m/x pushes. Today it is empty.
import express from "express";
import type { NextFunction, Request, Response } from "express";

export const prediction: string[] = [];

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
