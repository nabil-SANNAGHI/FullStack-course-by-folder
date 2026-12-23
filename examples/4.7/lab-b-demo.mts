// file: examples/4.7/lab-b-demo.mts
// Lab B demo: the API client against the Lab A server, then against a flaky stub.
// Run from the repository root: node examples/4.7/lab-b-demo.mts
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:http";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { withContext } from "../../acme-orders/server/src/context/request-context.mts";
import * as ev from "../../acme-orders/server/src/events/server-events.mts";
import { createApiClient } from "../../acme-orders/server/src/http/api-client.mts";
import * as http from "../../acme-orders/server/src/http/http-server.mts";
import { openOrderStore } from "../../acme-orders/server/src/store/file-store.mts";

const dir = await mkdtemp(path.join(os.tmpdir(), "lab-b-"));
const events = new ev.ServerEvents();
events.on("order.stored", (e) => {
  console.log(`server: stored ${e.ref} for ${e.requestId}`);
});
const store = ev.withEvents(await openOrderStore(dir), events);
const real = http.createOrderServer({ store, exportLines: () => Readable.from([]) });
let stubCalls = 0;
const stub = createServer((_req, res) => {
  stubCalls++;
  console.log(`stub: call ${stubCalls} -> ${stubCalls < 3 ? 503 : 200}`);
  res.writeHead(stubCalls < 3 ? 503 : 200).end("{}");
});
try {
  const base = `http://127.0.0.1:${await http.listen(real)}`;
  const client = createApiClient({ baseUrl: base, timeoutMs: 2_000, baseDelayMs: 1 });
  const order = {
    ref: "PO-9",
    tenantId: "t1",
    currency: "EUR",
    lines: [{ sku: "MUG", quantity: 2, unitPrice: "9.50" }],
  };
  const context = { requestId: "demo-1", tenantId: "t1" };
  await withContext(context, () => client.putOrder(order));
  console.log("getOrder PO-9:", (await client.getOrder("PO-9"))?.currency);
  console.log("getOrder PO-8:", await client.getOrder("PO-8"));
  const flaky = `http://127.0.0.1:${await http.listen(stub)}`;
  const again = createApiClient({ baseUrl: flaky, timeoutMs: 2_000, baseDelayMs: 1 });
  await again.putOrder(order);
  console.log(`putOrder resolved after ${stubCalls} calls`);
} finally {
  for (const server of [real, stub]) {
    server.closeAllConnections();
    server.close();
    if (server.listening) await once(server, "close");
  }
  await store.close();
  await rm(dir, { recursive: true, force: true });
}
