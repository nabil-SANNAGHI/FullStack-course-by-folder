// file: examples/5.7/lab-a-demo.mjs
// Lab A's demo (Section 5.7.11): the compiled AppModule (npm run build:nest) hosted on
// three ports, one adapter each: "file" on 3745, "memory" on 3746 and "sqlite" (a file
// in the temporary folder DEMO_DIR) on 3747. The same requests go to each: an order of
// t-acme is stored (201), read by t-acme (200), a 404 for t-globex, then an order whose
// ref has 65 characters (the file and memory adapters store it, the SQL table refuses
// it), then the app is closed and opened again over the same storage. Stub tokens are
// fixtures. It reads the LIVE compiled tree; wrapper: lab-a-demo.sh (ports, cleanup).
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

async function boot(adapter, port) {
  const env = { API_TOKEN: "a-demo-token-of-20-chars", DATA_DIR: path.join(dir, "data") };
  const logger = createLogger({ sink: () => {} });
  const sqliteFile = path.join(dir, "orders.sqlite");
  const options = { env, logger, adapter, ...(adapter === "sqlite" ? { sqliteFile } : {}) };
  const app = await NestFactory.create(AppModule.register(options),
    { logger: false, bodyParser: false });
  await app.listen(port, "127.0.0.1");
  return app;
}
async function show(base, label, path, init = {}) {
  // connection: close, so that no socket outlives the app it talked to
  const headers = { connection: "close", ...init.headers };
  const res = await fetch(`${base}${path}`, { ...init, headers });
  const body = (await res.text()).replace(/"lines":\[[^\]]*\]/, '"lines":[..]')
    .replace(/R{9,}/g, "R...");
  console.log(`  ${label.padEnd(28)} ${res.status} ${body.slice(0, 48)}`);
}

for (const [adapter, port] of [["file", 3745], ["memory", 3746], ["sqlite", 3747]]) {
  console.log(`== ${adapter} (${port})`);
  let app = await boot(adapter, port);
  let base = `http://127.0.0.1:${port}`;
  const post = (ref) => ({ method: "POST", headers: { ...JSON_TYPE, ...ANA }, body: order(ref) });
  await show(base, "POST PO-1, tok-ana", "/orders", post("PO-1"));
  await show(base, "GET PO-1, tok-ana", "/orders/PO-1", { headers: ANA });
  await show(base, "GET PO-1, tok-gus", "/orders/PO-1", { headers: GUS });
  await show(base, "GET /orders, tok-gus", "/orders", { headers: GUS });
  await show(base, "POST a 65-character ref", "/orders", post("R".repeat(65)));
  await app.close();
  app = await boot(adapter, port);
  base = `http://127.0.0.1:${port}`;
  await show(base, "after a restart: GET PO-1", "/orders/PO-1", { headers: ANA });
  await app.close();
}
