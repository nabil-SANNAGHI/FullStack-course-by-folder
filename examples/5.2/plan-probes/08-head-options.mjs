// Probe 08: HEAD and OPTIONS against the Part 04 server and the Express app at the
// Chapter 5.1 state, side by side. Imports lab files by a relative path; run it from
// acme-orders/ (node ../examples/5.2/plan-probes/08-head-options.mjs).
import http from "node:http";
import { listen, createOrderServer } from "../../../acme-orders/server/src/http/http-server.mts";
import { createExpressApp } from "../../../acme-orders/api-express/src/app.mts";
import { openTempStore } from "../../../acme-orders/api-contract/store-fixture.mts";

async function probe(name, make) {
  const fx = await openTempStore();
  const made = make(fx.options);
  const server = typeof made === "function" ? http.createServer(made) : made;
  const port = await listen(server);
  const base = `http://127.0.0.1:${port}`;
  await fetch(`${base}/orders`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ref: "PO-1", tenantId: "t", currency: "EUR", lines: [] }) });
  console.log(name);
  for (const [method, path] of [["HEAD", "/orders/PO-1"], ["HEAD", "/health"], ["HEAD", "/orders/export"], ["HEAD", "/orders"], ["OPTIONS", "/orders/PO-1"], ["OPTIONS", "/orders"], ["OPTIONS", "/nowhere"], ["PUT", "/orders"], ["DELETE", "/orders/PO-1"]]) {
    const res = await fetch(`${base}${path}`, { method });
    const body = await res.text();
    console.log(`  ${method} ${path} -> ${res.status} allow=${res.headers.get("allow")} ct=${res.headers.get("content-type")} body=${body.length}b`);
  }
  server.closeAllConnections(); server.close(); await fx.dispose();
}
await probe("Part 04 server", (o) => createOrderServer(o));
await probe("Express app (5.1 state)", (o) => createExpressApp(o));
