// file: examples/5.2/validate-basic.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import * as z from "zod";
import { errorLayer } from "./handle-error-cut.mts";
import { validate } from "./validate-cut.mts";

// Stand-in for the core's parseSupplierOrder (Section 1.12.8): a Result, not a throw.
const rowSchema = z.object({
  ref: z.string().min(1, "empty"),
  qty: z.int().positive("not positive"),
});
function parseRow(input: unknown) {
  const parsed = rowSchema.safeParse(input);
  if (parsed.success) return { ok: true, value: parsed.data } as const;
  const text = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
  return { ok: false, message: `row is invalid: ${text.join("; ")}` } as const;
}
// The body schema is an adapter: it reports the Result's message as one issue.
const orderBody = z.unknown().transform((input, ctx) => {
  const result = parseRow(input);
  if (result.ok) return result.value;
  ctx.issues.push({ code: "custom", message: result.message, input });
  return z.NEVER;
});
const listQuery = z.object({
  limit: z.string().regex(/^\d{1,3}$/, "digits only").transform(Number)
    .pipe(z.int().min(1).max(100)).default(20),
  cursor: z.string().optional(),
});
const orderParams = z.object({ ref: z.string().regex(/^PO-\d+$/, "not a ref") });

const app = express();
app.use(express.json());
app.get(
  "/orders/:ref",
  validate({ params: orderParams, query: listQuery }),
  (req, res) => {
    const { limit } = req.query;
    res.json({ limit, kind: typeof limit, keys: Object.keys(req.query) });
  },
);
app.post("/orders", validate({ body: orderBody }, { body: "INVALID_ORDER" }),
  (req, res) => {
    res.status(201).json(req.body);
  });
app.use(errorLayer((level, message, fields) => {
  console.log(`  log ${level} ${message} ${JSON.stringify(fields)}`);
}));

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;
const json = { "content-type": "application/json" };
const calls: [string, string, string?][] = [
  ["GET", "/orders/PO-1"],
  ["GET", "/orders/PO-1?limit=5&extra=x"],
  ["GET", "/orders/PO-1?limit=0x10"],
  ["GET", "/orders/bad?limit=0x10"],
  ["POST", "/orders", '{"ref":"PO-1","qty":2}'],
  ["POST", "/orders", '{"ref":"","qty":0}'],
];
try {
  for (const [method, path, body] of calls) {
    const init: RequestInit =
      body === undefined ? { method } : { method, body, headers: json };
    const res = await fetch(`http://127.0.0.1:${port}${path}`, init);
    const text = await res.text();
    const { error } = JSON.parse(text) as { error?: { code: string; message: string } };
    const shown = error ? `${error.code} | ${error.message}` : text;
    console.log(`${method} ${path} ${res.status} ${shown}`);
  }
} finally {
  server.close();
  await once(server, "close");
}
