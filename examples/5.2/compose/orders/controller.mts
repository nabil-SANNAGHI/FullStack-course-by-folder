// file: examples/5.2/compose/orders/controller.mts
// The controller of Section 5.2.6, built from the service it is given.
import type { Request, Response } from "express";
import type { NewOrder } from "../../layers/orders/schemas.mts";
import type { Service } from "./service.mts";

type Params = Record<string, string>;
type Post = Request<Params, unknown, NewOrder, Record<string, unknown>>;

export interface Controller {
  place(req: Post, res: Response): void;
  show(req: Request<{ ref: string }>, res: Response): void;
}

export function createController(service: Service): Controller {
  return {
    place: (req, res) => void res.status(201).json(service.place(req.body)),
    show(req, res) {
      const order = service.get(req.params.ref);
      if (order === undefined) {
        return void res.status(404).json({ error: { code: "NOT_FOUND" } });
      }
      res.json(order);
    },
  };
}
