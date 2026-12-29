// file: acme-orders/api-express/src/orders/router.mts
// The order API as an Express router: the same routes and JSON as createOrderServer
// (Section 4.7.11), over the same OrderStore, plus GET /orders (Section 5.2.11).
// Handlers answer directly; no try/catch: Express 5 passes a rejected promise to
// next(err) (Section 5.1.8), and the error layer of app.mts answers it.
import express from "express";
import type { Request, RequestHandler, Response, Router } from "express";
import { createInterface } from "node:readline";
import type { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { parseSupplierOrder } from "acme-orders";
import type { SupplierOrder } from "acme-orders";
import { pageAt } from "#lib/paginate.mts";
import { encodeCursor } from "../../../server/src/codec/cursor.mts";
import type { OrderServerOptions } from "../../../server/src/http/http-server.mts";
import { declaredLength } from "../middleware/declared-length.mts";
import { validate } from "../validation/validate.mts";
import { listQuery, orderBody } from "./schemas.mts";

const notFound = { error: { code: "NOT_FOUND" } };

// The method that is allowed on the route; any other method lands here (Section 5.1.5).
function notAllowed(allow: string): RequestHandler {
  return (_req, res) => {
    res.set("allow", allow);
    res.status(405).json({ error: { code: "METHOD_NOT_ALLOWED" } });
  };
}

interface Page {
  readonly items: readonly SupplierOrder[];
  readonly next?: string;
}

// The log is the only list the store has: the last line of a ref wins, and a ref keeps
// the position of its first line, so an update does not move it. The store has no
// clock, so the cursor's createdAtMs field carries that position (D52).
async function readPage(
  exportLines: () => Readable,
  { after, limit }: { after: number | undefined; limit: number },
): Promise<Page> {
  const byRef = new Map<string, { position: number; order: SupplierOrder }>();
  for await (const line of createInterface({ input: exportLines() })) {
    const parsed = parseSupplierOrder(JSON.parse(line));
    if (!parsed.ok) continue;
    const { ref } = parsed.value;
    const position = byRef.get(ref)?.position ?? byRef.size + 1;
    byRef.set(ref, { position, order: parsed.value });
  }
  const rest = [...byRef.values()].filter((e) => e.position > (after ?? 0));
  const { items } = pageAt(rest, 1, limit);
  const last = items.at(-1);
  const page = { items: items.map((e) => e.order) };
  if (last === undefined || items.length === rest.length) return page;
  const next = encodeCursor({ createdAtMs: last.position, id: last.order.ref });
  return { ...page, next };
}

export function ordersRouter(options: OrderServerOptions): Router {
  const { store, exportLines, bodyLimit = 1_048_576 } = options;
  // strict: "/orders/" is not "/orders"; caseSensitive: "/ORDERS" is not "/orders"
  // (Section 5.1.5), as in the Part 04 path switch.
  const router = express.Router({ strict: true, caseSensitive: true });

  router.route("/health")
    .get((_req, res) => void res.status(200).json({ status: "ok" }))
    .all(notAllowed("GET"));

  // Before "/orders/:ref", or ":ref" would capture "export" (Section 5.1.5).
  router.route("/orders/export")
    .get(async (_req: Request, res: Response) => {
      res.status(200).type("application/x-ndjson");
      await pipeline(exportLines(), res);
    })
    .all(notAllowed("GET"));

  router.route("/orders/:ref")
    .get((req, res) => {
      const order = store.get(req.params.ref);
      if (order === undefined) return void res.status(404).json(notFound);
      res.status(200).json(order);
    })
    .all(notAllowed("GET"));

  // The guard, the parser and validate sit on the POST only, in that order: the
  // guard answers a declared size first, the parser reads, validate checks the body.
  router.route("/orders")
    .get(validate({ query: listQuery }), async (req, res) => {
      const { limit, cursor } = req.query;
      const after = cursor?.createdAtMs;
      res.status(200).json(await readPage(exportLines, { after, limit }));
    })
    .post(
      declaredLength(bodyLimit),
      express.json({ limit: bodyLimit }),
      validate({ body: orderBody }, { body: "INVALID_ORDER" }),
      async (req, res) => {
        const order = req.body;
        await store.put(order);
        res.set("location", `/orders/${encodeURIComponent(order.ref)}`);
        res.status(201).json({ ref: order.ref });
      },
    )
    .all(notAllowed("GET, POST"));

  return router;
}
