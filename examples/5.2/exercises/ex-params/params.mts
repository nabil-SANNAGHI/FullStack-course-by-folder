// file: examples/5.2/exercises/ex-params/params.mts
// Exercise 2 (Sections 5.2.5, 5.2.11): validate the route parameter. `refParams` must
// accept a `ref` of 1 to 64 characters (z.string().min(1).max(64)), and the route
// GET /orders/:ref must run validate({ params: refParams }) before its handler, so a
// longer ref is 400 INVALID_PARAMS and the handler never runs. Today any ref passes.
import express from "express";
import type { Request, Response, Router } from "express";
import * as z from "zod";
import { validate } from "../lab.mts";
import type { SupplierOrder } from "../lab.mts";

export const refParams = z.object({ ref: z.string() });

export function refRouter(find: (ref: string) => SupplierOrder | undefined): Router {
  const router = express.Router();
  router.get("/orders/:ref", (req: Request<{ ref: string }>, res: Response) => {
    const order = find(req.params.ref);
    if (order === undefined) return void res.status(404).json({ error: "NOT_FOUND" });
    res.status(200).json(order);
  });
  void validate; // the import you will use
  return router;
}
