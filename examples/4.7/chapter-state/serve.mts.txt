// file: acme-orders/server/bin/serve.mts
// Usage: node server/bin/serve.mts [--dir .dev-orders] [--port 3661]
// Starts the order server. It has no shutdown handling: see Chapter 4.11.
import { createReadStream } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { ServerEvents, withEvents } from "../src/events/server-events.mts";
import { createOrderServer, listen } from "../src/http/http-server.mts";
import { LOG_NAME, openOrderStore } from "../src/store/file-store.mts";

const { values } = parseArgs({
  options: {
    dir: { type: "string", default: ".dev-orders" },
    port: { type: "string", default: "3661" },
  },
});

const events = new ServerEvents();
events.on("order.stored", (e) => {
  console.log(`stored ${e.ref} for request ${e.requestId ?? "none"}`);
});
const store = withEvents(await openOrderStore(values.dir), events);
// The export streams the raw log, superseded lines included.
const logFile = path.join(values.dir, LOG_NAME);
const server = createOrderServer({ store, exportLines: () => createReadStream(logFile) });
const port = await listen(server, Number(values.port));
console.log(`order server listening on http://127.0.0.1:${port}`);
