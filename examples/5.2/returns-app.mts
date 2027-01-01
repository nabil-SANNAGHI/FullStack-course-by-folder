// file: examples/5.2/returns-app.mts
// An app with two POST routes under /v1. /orders has validate (Section 5.2.5);
// /returns does not: the handler claims a body type and nothing checks it.
import express from "express";
import type { Express, Request, Response } from "express";
import * as z from "zod";
import { errorLayer } from "./handle-error-cut.mts";
import { newOrder } from "./layers/orders/schemas.mts";
import { validate } from "./validate-cut.mts";

type Qty = { qty: number };
const returnBody = z.object({ qty: z.int("not an integer") });

export function buildApp(forgotten: boolean): Express {
  const router = express.Router();
  router.post("/orders", validate({ body: newOrder }, { body: "INVALID_ORDER" }),
    (req, res) => void res.status(201).json(req.body));
  const handler = (req: Request<Record<string, string>, unknown, Qty>, res: Response) => {
    res.status(201).json({ type: typeof req.body.qty, plusOne: req.body.qty + 1 });
  };
  if (forgotten) router.post("/returns", handler);
  else router.post("/returns", validate({ body: returnBody }), handler);
  const app = express();
  app.use(express.json());
  app.use("/v1", router);
  app.use(errorLayer(() => undefined));
  return app;
}
