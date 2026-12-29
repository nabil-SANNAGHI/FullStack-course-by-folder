// file: examples/5.2/broken-limit.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { Request, Response } from "express";
import * as z from "zod";

const refs = ["PO-1", "PO-2", "PO-3", "PO-4", "PO-5"];
const limitSchema = z
  .string()
  .regex(/^\d{1,3}$/)
  .transform(Number)
  .pipe(z.int().min(1).max(100))
  .default(20);

const app = express();
app.get("/broken", (req: Request, res: Response) => {
  const limit = +(req.query.limit as string);
  res.json({ limit, refs: refs.slice(0, limit) });
});
app.get("/fixed", (req: Request, res: Response) => {
  const parsed = limitSchema.safeParse(req.query.limit);
  if (!parsed.success) {
    res.status(400).json({ error: { code: "INVALID_QUERY" } });
    return;
  }
  res.json({ limit: parsed.data, refs: refs.slice(0, parsed.data) });
});

const server = app.listen(0, "127.0.0.1");
try {
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  for (const route of ["/broken", "/fixed"]) {
    for (const query of ["limit=2", "limit=1&limit=2", ""]) {
      const res = await fetch(`http://127.0.0.1:${port}${route}?${query}`);
      console.log(`${route}?${query}`.padEnd(24), res.status, await res.text());
    }
  }
} finally {
  server.close();
  await once(server, "close");
}
