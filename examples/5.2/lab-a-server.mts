// file: examples/5.2/lab-a-server.mts
// Section 5.2.11's demo server: the Part 04 server or the Express app of Lab A over a
// real file store in the temporary folder, on the port in PORT, in one of the fixture's
// scenarios. Both write the same log rows, one compact line each, to the standard output.
// Usage: PORT=3704 node examples/5.2/lab-a-server.mts express|part04 [scenario]
import http from "node:http";
import type { Scenario } from "../../acme-orders/api-contract/order-api.suite.mts";
import { openTempStore } from "../../acme-orders/api-contract/store-fixture.mts";
import { createExpressApp } from "../../acme-orders/api-express/src/app.mts";
import {
  createOrderServer,
  listen,
} from "../../acme-orders/server/src/http/http-server.mts";
import { createLogger } from "../../acme-orders/server/src/log/logger.mts";

const which = process.argv[2];
const scenario = (process.argv[3] ?? "normal") as Scenario;
if (which !== "express" && which !== "part04") {
  throw new Error("usage: lab-a-server.mts express|part04 [scenario]");
}
const port = Number(process.env["PORT"]);
const logger = createLogger({
  sink(line) {
    const row = JSON.parse(line) as Record<string, unknown>;
    if (row["msg"] === "access") return; // the access line has a duration-free twin
    const { level, msg, code, status } = row;
    console.log(`  log ${level} ${msg} ${code ?? ""} ${status ?? ""}`.trimEnd());
  },
});
const { options } = await openTempStore(scenario);
const withLog = { ...options, logger };
const server = which === "express"
  ? http.createServer(createExpressApp(withLog))
  : createOrderServer(withLog);
await listen(server, port);
