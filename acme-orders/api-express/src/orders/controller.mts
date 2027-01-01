// file: acme-orders/api-express/src/orders/controller.mts
// The edge of the order feature: the only file that reads a Request or writes a
// Response for orders. The types after `validate` are its schemas' outputs (Section
// 5.2.5); a service never sees either object. The bytes are those of Lab A.
import type { Request, Response } from "express";
import { pipeline } from "node:stream/promises";
import type { SupplierOrder } from "acme-orders";
import type * as z from "zod";
import type { listQuery } from "./schemas.mts";
import type { OrderService } from "./service.mts";

const notFound = { error: { code: "NOT_FOUND" } };

type Params = Record<string, string>;
type NewOrderRequest = Request<Params, unknown, SupplierOrder, Record<string, unknown>>;
type ListRequest = Request<Params, unknown, unknown, z.output<typeof listQuery>>;

export interface OrdersController {
  create(req: NewOrderRequest, res: Response): Promise<void>;
  get(req: Request<{ ref: string }>, res: Response): void;
  list(req: ListRequest, res: Response): Promise<void>;
  export(req: Request, res: Response): Promise<void>;
}

export function createOrdersController(service: OrderService): OrdersController {
  return {
    async create(req, res) {
      const order = req.body;
      await service.place(order);
      res.set("location", `/orders/${encodeURIComponent(order.ref)}`);
      res.status(201).json({ ref: order.ref });
    },
    get(req, res) {
      const order = service.find(req.params.ref);
      if (order === undefined) return void res.status(404).json(notFound);
      res.status(200).json(order);
    },
    async list(req, res) {
      const { limit, cursor } = req.query;
      res.status(200).json(await service.list({ cursor, limit }));
    },
    async export(_req, res) {
      res.status(200).type("application/x-ndjson");
      await pipeline(service.exportLines(), res);
    },
  };
}
