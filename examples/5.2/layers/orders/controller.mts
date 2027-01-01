// file: examples/5.2/layers/orders/controller.mts
// The controller: the only file that touches req and res. It reads validated input,
// calls the service and chooses the status.
import type { Request, Response } from "express";
import * as service from "./service.mts";
import type { NewOrder } from "./schemas.mts";

type Params = Record<string, string>;
type Post = Request<Params, unknown, NewOrder, Record<string, unknown>>;

export function place(req: Post, res: Response): void {
  res.status(201).json(service.place(req.body));
}

export function show(req: Request<{ ref: string }>, res: Response): void {
  const order = service.get(req.params.ref);
  if (order === undefined) {
    return void res.status(404).json({ error: { code: "NOT_FOUND" } });
  }
  res.json(order);
}
