// file: examples/5.2/solutions/ex-params/params.mts
// Solution of exercise 2 (Sections 5.2.5, 5.2.11): the schema is an object with one key,
// because validate reads req.params, which is an object; the route gets the check as its
// first handler, so the handler after it reads a `ref` that passed.
import express from "express";
import type { Request, Response, Router } from "express";
import * as z from "zod";
import { validate } from "../../exercises/lab.mts";
import type { SupplierOrder } from "../../exercises/lab.mts";

export const refParams = z.object({ ref: z.string().min(1).max(64) });

export function refRouter(find: (ref: string) => SupplierOrder | undefined): Router {
  const router = express.Router();
  router.get("/orders/:ref", validate({ params: refParams }),
    (req: Request<{ ref: string }>, res: Response) => {
      const order = find(req.params.ref);
      if (order === undefined) return void res.status(404).json({ error: "NOT_FOUND" });
      res.status(200).json(order);
    });
  return router;
}
