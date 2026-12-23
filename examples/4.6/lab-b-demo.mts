// file: examples/4.6/lab-b-demo.mts
// Lab B (4.6.12): three requests put an order each; one listener, registered once at
// start-up, prints the request id and the ref.
// Run from acme-orders: node ../examples/4.6/lab-b-demo.mts
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { withContext } from "../../acme-orders/server/src/context/request-context.mts";
import {
  ServerEvents,
  withEvents,
} from "../../acme-orders/server/src/events/server-events.mts";
import { openOrderStore } from "../../acme-orders/server/src/store/file-store.mts";

const dir = await mkdtemp(path.join(os.tmpdir(), "events-demo-"));
try {
  const events = new ServerEvents();
  events.on("order.stored", (e) => console.log(`${e.requestId ?? "-"} ${e.ref}`));
  await using store = withEvents(await openOrderStore(dir), events);
  const puts = [1, 2, 3].map((n) =>
    withContext({ requestId: `req-${n}`, tenantId: "t1" }, () =>
      store.put({
        ref: `PO-${n}`,
        tenantId: "t1",
        currency: "EUR",
        lines: [{ sku: "MUG", quantity: n, unitPrice: "9.50" }],
      }),
    ),
  );
  await Promise.all(puts);
  await store.put({ ref: "PO-4", tenantId: "t1", currency: "EUR", lines: [] });
  console.log(`stored ${store.size}`);
} finally {
  await rm(dir, { recursive: true, force: true });
}
