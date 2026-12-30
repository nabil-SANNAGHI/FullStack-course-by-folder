// file: examples/5.2/exercises/ex-typed/typed.mts
// Exercise 3 (Sections 5.2.5, 5.2.10): types that are true. In typedApp(), make
// POST /orders run validate({ body: orderBody }, { body: "INVALID_ORDER" }) so
// req.body is a SupplierOrder with no cast, and add, right before a line that reads
// `req.body.nope`, a `// @ts-expect-error` comment: the compiler must reject it.
// In lieApp() keep the claim and drop the proof: the handler says its body is a
// SupplierOrder (a type argument) and nothing validates it. Today typedApp() has no
// validate, so req.body is `any`, and lieApp() is typedApp().
import express from "express";
import type { Express } from "express";
import { errorHandler, silentLogger } from "../lab.mts";

export function typedApp(): Express {
  const app = express();
  app.use(express.json());
  app.post("/orders", (req, res) => {
    res.status(201).json({ ref: req.body.ref, lines: Array.isArray(req.body.lines) });
  });
  app.use(errorHandler(silentLogger));
  return app;
}

export function lieApp(): Express {
  return typedApp();
}
