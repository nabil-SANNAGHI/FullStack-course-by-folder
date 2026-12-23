// file: examples/4.8/lab-b-500.mts
// The real server with a store whose put fails with a bug: the caller gets a 500 with
// no detail and the log gets the message and the request id. Port 0, closed in finally.
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import {
  createOrderServer,
  listen,
} from "../../acme-orders/server/src/http/http-server.mts";
import { createLogger } from "../../acme-orders/server/src/log/logger.mts";
import type { Fields } from "../../acme-orders/server/src/log/logger.mts";
import {
  openOrderStore,
  type OrderStore,
} from "../../acme-orders/server/src/store/file-store.mts";

const dir = await mkdtemp(path.join(os.tmpdir(), "lab-b-500-"));
const real = await openOrderStore(dir);
const bug = new TypeError("cannot read 'ref' of undefined");
const store: OrderStore = Object.create(real, {
  put: { value: async () => { throw bug; } },
});
const lines: string[] = [];
const server = createOrderServer({
  store,
  exportLines: () => Readable.from([]),
  logger: createLogger({ sink: (line) => void lines.push(line) }),
});
try {
  const port = await listen(server);
  const order = { ref: "PO-9", tenantId: "t1", currency: "EUR",
    lines: [{ sku: "MUG", quantity: 2, unitPrice: "9.50" }] };
  const res = await fetch(`http://127.0.0.1:${port}/orders`, {
    method: "POST",
    body: JSON.stringify(order),
    headers: { "x-request-id": "demo-500", "x-tenant-id": "acme" },
  });
  console.log(`POST /orders -> ${res.status} ${await res.text()}`);
} finally {
  server.closeAllConnections();
  server.close();
  await real.close();
  await rm(dir, { recursive: true, force: true });
}
for (const line of lines) {
  const row = JSON.parse(line) as Fields;
  const error = row.error as Fields | undefined;
  if (error) delete error.stack; // the stack is long and holds this machine's paths
  console.log(JSON.stringify({ ...row, time: "T" }));
}
