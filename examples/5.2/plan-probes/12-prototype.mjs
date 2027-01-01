// Probe 12: a throwaway prototype of the Lab A pieces, to check the design before it is
// planned: error middleware over handleError/mapError (with a body-parser adapter),
// validate({ params, query, body }) that replaces req.query through defineProperty,
// and GET /orders?limit&cursor over the log lines with cursor.mts and pageAt().
import express from "express";
import http from "node:http";
import { createInterface } from "node:readline";
import * as z from "zod";
import { parseSupplierOrder } from "../../../acme-orders/src/index.mts";
import { handleError } from "../../../acme-orders/server/src/http/error-handler.mts";
import { HttpError } from "../../../acme-orders/server/src/http/body.mts";
import { decodeCursor, encodeCursor, CursorError } from "../../../acme-orders/server/src/codec/cursor.mts";
import { pageAt } from "../../../acme-orders/src/lib/paginate.mts";
import { createLogger } from "../../../acme-orders/server/src/log/logger.mts";
import { openTempStore } from "../../../acme-orders/api-contract/store-fixture.mts";

// --- errors/ : turn what Express middleware throws into what mapError knows
function toKnown(error) {
  if (error instanceof HttpError) return error;
  const status = typeof error?.status === "number" ? error.status : undefined;
  if (status !== undefined && status >= 400 && status < 500 && typeof error.type === "string") {
    if (error.type === "entity.too.large") return new HttpError(413, "BODY_TOO_LARGE", "body too large");
    if (error.type === "entity.parse.failed") return new HttpError(400, "BAD_JSON", "the body is not JSON");
    return new HttpError(status, "BAD_REQUEST", "the request cannot be read");
  }
  return error;
}
const rows = [];
const logger = createLogger({ sink: (l) => rows.push(JSON.parse(l)) });
const errorHandler = () => (err, _req, res, _next) => handleError(res, toKnown(err), logger);

// --- validation/
class RequestValidationError extends HttpError {
  constructor(where, code, issues) {
    super(400, code, issues.map((i) => (i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message)).join("; "));
    this.where = where;
  }
}
function validate(schemas, codes = {}) {
  return (req, _res, next) => {
    for (const where of ["params", "query", "body"]) {
      const schema = schemas[where];
      if (schema === undefined) continue;
      const r = schema.safeParse(req[where]);
      if (!r.success) return next(new RequestValidationError(where, codes[where] ?? `INVALID_${where.toUpperCase()}`, r.error.issues));
      if (where === "query") Object.defineProperty(req, "query", { value: r.data, configurable: true, enumerable: true });
      else req[where] = r.data;
    }
    next();
  };
}
const cursorSchema = z.string().transform((text, ctx) => {
  try { return decodeCursor(text); } catch (e) { if (!(e instanceof CursorError)) throw e; ctx.issues.push({ code: "custom", message: e.message, input: text }); return z.NEVER; }
});
const listQuery = z.object({
  limit: z.string().regex(/^\d{1,3}$/, "limit must be a whole number").transform(Number).pipe(z.int().min(1).max(100)).default(20),
  cursor: cursorSchema.optional(),
});
const orderBody = z.unknown().transform((input, ctx) => {
  const r = parseSupplierOrder(input);
  if (r.ok) return r.value;
  ctx.issues.push({ code: "custom", message: r.error.message, input }); return z.NEVER;
});

// --- orders/ : list from the log lines (last line per ref wins; position = first appearance)
async function list(exportLines, { after, limit }) {
  const byRef = new Map();
  for await (const line of createInterface({ input: exportLines(), crlfDelay: Infinity })) {
    const parsed = parseSupplierOrder(JSON.parse(line));
    if (!parsed.ok) continue;
    const o = parsed.value;
    byRef.set(o.ref, { position: byRef.get(o.ref)?.position ?? byRef.size + 1, order: o });
  }
  const all = [...byRef.values()];
  const rest = after === undefined ? all : all.filter((e) => e.position > after.createdAtMs);
  const page = pageAt(rest, 1, limit);
  const last = page.items.at(-1);
  const more = rest.length > page.items.length;
  return { items: page.items.map((e) => e.order), next: more && last ? encodeCursor({ createdAtMs: last.position, id: last.order.ref }) : undefined };
}

const fx = await openTempStore();
const { store, exportLines } = fx.options;
const app = express();
app.set("etag", false); app.disable("x-powered-by");
app.get("/orders", validate({ query: listQuery }), async (req, res) => {
  const { limit, cursor } = req.query;
  const page = await list(exportLines, { after: cursor, limit });
  res.json(page.next === undefined ? { items: page.items } : { items: page.items, next: page.next });
});
app.post("/orders", express.json({ limit: 200 }), validate({ body: orderBody }, { body: "INVALID_ORDER" }), async (req, res) => {
  await store.put(req.body); res.status(201).json({ ref: req.body.ref });
});
app.get("/boom", async () => { await Promise.reject(new Error("db down")); });
app.use(errorHandler());
const s = http.createServer(app).listen(0); await new Promise((r) => s.once("listening", r));
const base = `http://127.0.0.1:${s.address().port}`;
const j = async (r) => `${r.status} ${(await r.text()).slice(0, 140)}`;
const post = (b, extra = {}) => fetch(`${base}/orders`, { method: "POST", headers: { "content-type": "application/json", ...extra }, body: typeof b === "string" ? b : JSON.stringify(b) });
for (const n of [1, 2, 3, 4, 5]) await post({ ref: `PO-${n}`, tenantId: "t", currency: "EUR", lines: [] });
await post({ ref: "PO-2", tenantId: "t", currency: "USD", lines: [] }); // an update: same position
let r = await fetch(`${base}/orders?limit=2`); const p1 = await r.json(); console.log("page 1:", JSON.stringify({ refs: p1.items.map((o) => o.ref), next: p1.next !== undefined }));
r = await fetch(`${base}/orders?limit=2&cursor=${p1.next}`); const p2 = await r.json(); console.log("page 2:", JSON.stringify({ refs: p2.items.map((o) => `${o.ref}:${o.currency}`), next: p2.next !== undefined }));
r = await fetch(`${base}/orders?limit=2&cursor=${p2.next}`); const p3 = await r.json(); console.log("page 3:", JSON.stringify({ refs: p3.items.map((o) => o.ref), next: p3.next }));
for (const q of ["limit=0", "limit=abc", "limit=0x10", "limit=1e2", "limit=101", "limit=1&limit=2", "cursor=%%%", "cursor=AAAA", "limit=3&extra=1", ""]) console.log(`GET ?${q}`.padEnd(24), (await j(await fetch(`${base}/orders?${q}`))).slice(0, 120));
console.log("POST invalid:", await j(await post({ ref: "x" })));
console.log("POST bad json:", await j(await post("{bad")));
console.log("POST too big:", await j(await post({ ref: "x".repeat(300) })));
console.log("GET /boom:", await j(await fetch(`${base}/boom`)));
console.log("log rows:", JSON.stringify(rows.map((x) => [x.level, x.msg, x.code, x.status])));
s.closeAllConnections(); s.close(); await fx.dispose();
