// file: examples/5.7/lab-b-demo.mjs
// Lab B's demo (Section 5.7.12): the compiled AppModule (npm run build:nest) hosted on
// three ports, one adapter each: "file" on 3745, "memory" on 3746 and "sqlite" (a file
// in the temporary folder DEMO_DIR) on 3747. The same requests go to each: a batch of
// three orders of t-acme (201 with the count), the list of t-acme, a batch whose third
// order has a 65-character ref (the file and memory adapters store it, the SQL table
// refuses it and the batch stores none), an empty batch (400), GET on the batch route
// (405), then the app is closed and opened again over the same storage. After each
// request the number of `orders placed` rows the app logged so far is printed. Stub
// tokens are fixtures. It reads the LIVE compiled tree; wrapper: lab-b-demo.sh.
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = path.resolve(import.meta.dirname, "../../acme-orders");
const require = createRequire(path.join(root, "package.json"));
require("reflect-metadata");
const { NestFactory } = require("@nestjs/core");
const load = (file) => import(pathToFileURL(path.join(root, "api-nest/dist/api-nest", file)));
const { AppModule } = await load("src/app.module.mjs");
const { createLogger } = await load("../server/src/log/logger.mjs");

const dir = process.env.DEMO_DIR;
const ANA = { authorization: "Bearer tok-ana" };
const GUS = { authorization: "Bearer tok-gus" };
const JSON_TYPE = { "content-type": "application/json" };
const order = (ref) => JSON.stringify({ ref, tenantId: "t1", currency: "EUR",
  lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }] });

const rows = [];
async function boot(adapter, port) {
  const env = { API_TOKEN: "a-demo-token-of-20-chars", DATA_DIR: path.join(dir, "data") };
  const logger = createLogger({ sink: (line) => rows.push(JSON.parse(line)) });
  const sqliteFile = path.join(dir, "orders.sqlite");
  const options = { env, logger, adapter, ...(adapter === "sqlite" ? { sqliteFile } : {}) };
  const app = await NestFactory.create(AppModule.register(options),
    { logger: false, bodyParser: false });
  await app.listen(port, "127.0.0.1");
  return app;
}
function summary(text) {
  try {
    const body = JSON.parse(text);
    if (Array.isArray(body.items)) {
      return `items [${body.items.map((o) => o.ref.replace(/R{9,}/, "R...")).join(",")}]`;
    }
    if (body.ref !== undefined) return `ref ${body.ref}`;
    if (body.error !== undefined) return `error ${body.error.code}`;
    return text;
  } catch {
    return text.slice(0, 40);
  }
}
async function show(base, label, path, init = {}) {
  // connection: close, so that no socket outlives the app it talked to
  const headers = { connection: "close", ...init.headers };
  const res = await fetch(`${base}${path}`, { ...init, headers });
  const logged = rows.filter((row) => row.msg === "orders placed").length;
  const text = summary(await res.text());
  console.log(`  ${label.padEnd(26)} ${res.status} ${text.padEnd(36)} rows ${logged}`);
}

for (const [adapter, port] of [["file", 3745], ["memory", 3746], ["sqlite", 3747]]) {
  console.log(`== ${adapter} (${port})`);
  rows.length = 0;
  let app = await boot(adapter, port);
  let base = `http://127.0.0.1:${port}`;
  const batch = (...refs) => ({ method: "POST", headers: { ...JSON_TYPE, ...ANA },
    body: `{"orders":[${refs.map(order).join(",")}]}` });
  await show(base, "batch of PO-1 to PO-3", "/orders/batch", batch("PO-1", "PO-2", "PO-3"));
  await show(base, "GET /orders, tok-ana", "/orders", { headers: ANA });
  await show(base, "GET /orders, tok-gus", "/orders", { headers: GUS });
  await show(base, "batch with a 65-char ref", "/orders/batch",
    batch("PO-4", "PO-5", "R".repeat(65)));
  await show(base, "GET /orders, tok-ana", "/orders", { headers: ANA });
  await show(base, "an empty batch", "/orders/batch", batch());
  await show(base, "GET /orders/batch", "/orders/batch", { headers: ANA });
  await app.close();
  rows.length = 0;
  app = await boot(adapter, port);
  base = `http://127.0.0.1:${port}`;
  await show(base, "after a restart: GET PO-3", "/orders/PO-3", { headers: ANA });
  await app.close();
}
