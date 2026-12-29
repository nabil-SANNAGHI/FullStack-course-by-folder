// file: examples/5.2/fat-handler.mts
// The before: one file where each POST handler parses, decides, stores and formats.
import express from "express";
import type { Express } from "express";
import * as z from "zod";
import { errorLayer } from "./handle-error-cut.mts";

export function fatApp(): Express {
  const rows = new Map<string, { ref: string; qty: number }>();
  const app = express();
  app.use(express.json());
  app.post("/orders", (req, res) => {
    const body = z.object({
      ref: z.string().min(1, "empty"),
      qty: z.int("not an integer"),
    });
    const parsed = body.safeParse(req.body); // parse
    if (!parsed.success) {
      const message = parsed.error.issues
        .map(({ path, message }) =>
          path.length === 0 ? message : `${path.join(".")}: ${message}`)
        .join("; ");
      const error = { code: "INVALID_ORDER", message };
      return void res.status(400).json({ error });
    }
    if (parsed.data.qty > 100) { // decide
      const error = { code: "INVALID_INPUT", message: "qty above 100" };
      return void res.status(400).json({ error });
    }
    rows.set(parsed.data.ref, parsed.data); // store
    res.status(201).json(parsed.data); // format
  });
  app.get("/orders/:ref", (req, res) => {
    const order = rows.get(req.params.ref);
    if (order === undefined) {
      return void res.status(404).json({ error: { code: "NOT_FOUND" } });
    }
    res.json(order);
  });
  app.use(errorLayer(() => undefined));
  return app;
}
