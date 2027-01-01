// file: examples/5.4/lab-b-survivor-probe.mjs
// The inputs that probe-lab-b-survivors.sh runs against the compiled application of a
// scratch copy (SCRATCH, the folder that holds api-nest/dist) and prints as `name: value`
// lines: one line per observation, so a mutant that behaves like the original prints the
// same lines. Run with `node --enable-source-maps`. Each observation is an input that
// the tests of Lab B do not use: a form-encoded body, a query with two bad fields, the
// whole POST answer, the bytes of the export, the metadata of the decorated classes.
// It starts the host as createNestHost builds it, over a real store in a temporary
// folder, with the log level at error so that no row reaches the output.
import { mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const scratch = process.env.SCRATCH;
const require = createRequire(path.join(scratch, "package.json"));
require("reflect-metadata");
const load = (file) => import(pathToFileURL(path.join(scratch, "api-nest/dist", file)));
const { createNestHost } = await load("api-nest/src/nest-host.mjs");
const { OrdersController } = await load("api-nest/src/orders/orders.controller.mjs");
const { OrdersService } = await load("api-nest/src/orders/orders.service.mjs");
const { openTempStore } = await load("api-contract/store-fixture.mjs");
const { listen } = await load("server/src/http/http-server.mjs");

const say = (name, value) => console.log(`${name}: ${value}`);
const order = (ref) => ({ ref, tenantId: "t1", currency: "EUR",
  lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }] });
const json = { "content-type": "application/json" };
const post = (base, body, headers = json) => fetch(`${base}/orders`, {
  method: "POST",
  headers,
  body: typeof body === "string" ? body : JSON.stringify(body),
});
const skip = ["date", "connection", "keep-alive"]; // not the application's

async function start(scenario = "normal") {
  const fixture = await openTempStore(scenario);
  const env = { API_TOKEN: "a-test-token-of-20-chars-or-more", LOG_LEVEL: "error" };
  const host = createNestHost(env);
  const server = await host.createServer(fixture.options);
  const port = await listen(server);
  const stop = async () => {
    server.closeAllConnections();
    server.close();
    await host.close();
    await fixture.dispose();
  };
  return { base: `http://127.0.0.1:${port}`, stop };
}

// 1. a form-encoded body: the status, and the start of the message
{
  const { base, stop } = await start();
  const form = { "content-type": "application/x-www-form-urlencoded" };
  const res = await post(base, "ref=PO-1&tenantId=t1", form);
  const { message } = (await res.json()).error;
  say("form-encoded body", `${res.status} ${message.slice(25, 65)}`);
  await stop();
}
// 2. a query with two bad fields: how the messages are joined, and how many there are
{
  const { base, stop } = await start();
  const res = await fetch(`${base}/orders?limit=0&cursor=%21%21`);
  const { message } = (await res.json()).error;
  const short = message.replace(/Too small: expected number to be >=1/, "limit")
    .replace(/cursor has bad characters/, "cursor");
  say("bad fields", `${res.status} ${short}`);
  await stop();
}
// 3. the whole POST answer: a valid order twice, an invalid one
{
  const { base, stop } = await start();
  for (const [label, body] of [["valid", order("PO-2")], ["again", order("PO-2")],
    ["invalid", { ref: "PO-3" }]]) {
    const res = await post(base, body);
    const headers = [...res.headers.keys()].filter((k) => !skip.includes(k)).sort();
    const keys = Object.keys(await res.json()).join("+");
    say(`POST ${label}`, `${res.status} ${headers.join(",")} body:${keys}`);
  }
  await stop();
}
// 4. the export: the bytes of two orders and the headers of the answer
{
  const { base, stop } = await start();
  await post(base, order("PO-4"));
  await post(base, order("PO-5"));
  const res = await fetch(`${base}/orders/export`);
  const headers = [...res.headers.keys()].filter((k) => !skip.includes(k)).sort();
  const text = await res.text();
  say("export", `${res.status} ${headers.join(",")} ${text.length} bytes, ` +
    `${text.trim().split("\n").length} lines`);
  await stop();
}
// 4b. the export of 300 orders
{
  const { base, stop } = await start();
  for (let n = 1; n <= 300; n++) await post(base, order(`PO-${n}`));
  const res = await fetch(`${base}/orders/export`);
  const text = await res.text();
  say("export of 300", `${res.status} ${text.length} bytes, ` +
    `${text.trim().split("\n").length} lines`);
  await stop();
}
// 5. a lower-case ref
{
  const { base, stop } = await start();
  await post(base, order("po-1"));
  say("GET a lower-case ref", (await fetch(`${base}/orders/po-1`)).status);
  await stop();
}
// 6. the metadata of the handlers and the decorated classes
{
  const handler = OrdersController.prototype.create;
  say("create metadata", ["path", "method", "__httpCode__"]
    .map((k) => `${k}=${JSON.stringify(Reflect.getMetadata(k, handler))}`).join(" "));
  for (const [name, cls] of [["OrdersService", OrdersService],
    ["OrdersController", OrdersController]]) {
    say(`${name} __injectable__`, Reflect.getMetadata("__injectable__", cls));
  }
}
