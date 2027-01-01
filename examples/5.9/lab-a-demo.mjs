// file: examples/5.9/lab-a-demo.mjs
// Lab A's demo (Section 5.9.11): the quote and audit service is its own process (a
// fork of lab-a-service-entry.mjs on port 3745) and the compiled order API
// (`npm run build:nest`) is hosted here on port 3746 with the `quotes` option. A quote
// goes over TCP, a bad body is refused at the edge, a stored order reaches the audit
// service with its tenant and request id, and then the service process is stopped: the
// quote is a 503 and the order is still a 201. No port, pid or time is printed. It
// reads the LIVE compiled tree; wrapper: lab-a-demo.sh (ports, cleanup).
import { fork } from "node:child_process";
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

const SERVICE_PORT = 3745;
const API_PORT = 3746;
const ANA = { authorization: "Bearer tok-ana", "content-type": "application/json" };
const lines = [{ sku: "MUG", quantity: 2, unitPriceMinor: 3_000 }];

// The service process, and a way to ask it something and wait for its answer.
const child = fork(path.join(import.meta.dirname, "lab-a-service-entry.mjs"),
  { env: { ...process.env, SERVICE_PORT: String(SERVICE_PORT) } });
const next = () => new Promise((resolve) => child.once("message", resolve));
await next(); // ready
const exited = new Promise((resolve) => child.once("exit", resolve));

const rows = [];
const logger = createLogger({ sink: (line) => rows.push(JSON.parse(line)) });
const app = await NestFactory.create(AppModule.register({
  env: { API_TOKEN: "a-demo-token-of-20-chars" }, logger, adapter: "memory",
  quotes: { quoteService: { port: SERVICE_PORT }, auditService: { port: SERVICE_PORT } },
}), { logger: false, bodyParser: false });
await app.listen(API_PORT, "127.0.0.1");
const base = `http://127.0.0.1:${API_PORT}`;
const post = async (route, body, headers = {}) => {
  // connection: close, so that no socket outlives the app it talked to
  const res = await fetch(`${base}${route}`, { method: "POST", body: JSON.stringify(body),
    headers: { connection: "close", ...ANA, ...headers } });
  return { status: res.status, body: await res.json() };
};
const order = (ref) => ({ ref, tenantId: "t1", currency: "EUR",
  lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }] });
const show = (label, value) => console.log(`  ${label.padEnd(26)}${value}`);

try {
  console.log("== the service is up");
  const quote = await post("/quotes", { lines });
  const { total, applied } = quote.body;
  show("POST /quotes", `${quote.status} total ${total.amountMinor} ${applied.join(",")}`);
  const bad = await post("/quotes", { lines: [] });
  show("POST /quotes, no lines", `${bad.status} ${bad.body.error.code}`);
  const stored = await post("/orders", order("PO-1"), { "x-request-id": "demo-1" });
  show("POST /orders", String(stored.status));
  child.send({ cmd: "rows", count: 1 });
  show("audit rows", JSON.stringify((await next()).rows));

  console.log("== the service process is stopped");
  child.send({ cmd: "stop" });
  await exited;
  const down = await post("/quotes", { lines });
  show("POST /quotes", `${down.status} ${JSON.stringify(down.body)}`);
  const kept = await post("/orders", order("PO-2"));
  show("POST /orders", String(kept.status));
  await new Promise((resolve) => {
    const check = () => rows.some((r) => r.msg === "audit event not sent")
      ? resolve(undefined) : setImmediate(check);
    check();
  });
  show("audit event not sent", rows.filter((r) => r.msg === "audit event not sent")
    .map((r) => r.ref).join(" "));
} finally {
  await app.close();
  if (child.exitCode === null) child.kill("SIGKILL");
}
