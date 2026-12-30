// file: examples/5.2/solutions/ex-typed/typed.mts
// Solution of exercise 3 (Sections 5.2.5, 5.2.10): validate's type arguments are its
// schemas' outputs, so after it req.body is a SupplierOrder and `nope` is an error.
// lieApp() claims the same type with a type argument and no validate: it compiles, and
// a body whose `lines` is text still reaches the handler.
import express from "express";
import type { Express, Request, Response } from "express";
import { errorHandler, orderBody, silentLogger, validate } from "../../exercises/lab.mts";
import type { SupplierOrder } from "../../exercises/lab.mts";

export function typedApp(): Express {
  const app = express();
  app.use(express.json());
  app.post("/orders", validate({ body: orderBody }, { body: "INVALID_ORDER" }),
    (req, res) => {
      // @ts-expect-error a SupplierOrder has no `nope`
      void req.body.nope;
      res.status(201).json({ ref: req.body.ref, lines: Array.isArray(req.body.lines) });
    });
  app.use(errorHandler(silentLogger));
  return app;
}

type Claimed = Request<Record<string, string>, unknown, SupplierOrder>;

export function lieApp(): Express {
  const app = express();
  app.use(express.json());
  app.post("/orders", (req: Claimed, res: Response) => {
    res.status(201).json({ ref: req.body.ref, lines: Array.isArray(req.body.lines) });
  });
  app.use(errorHandler(silentLogger));
  return app;
}
