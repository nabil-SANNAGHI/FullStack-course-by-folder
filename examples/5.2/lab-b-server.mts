// file: examples/5.2/lab-b-server.mts
// Section 5.2.12's demo server: the app root of Lab B used twice, in one process.
//   node examples/5.2/lab-b-server.mts two    app A on PORT_A (prefix "/v1", three
//     orders) and app B on PORT_B (no prefix, one order), each over its own fake
//   node examples/5.2/lab-b-server.mts bad    createApp with the prefix "v1"
// The error layer's log rows are written to the standard output, one short line each.
import http from "node:http";
import type { SupplierOrder } from "../../acme-orders/src/index.mts";
import { createApp } from "../../acme-orders/api-express/src/create-app.mts";
import {
  createFakeRepository,
} from "../../acme-orders/api-express/test/fake-repository.mts";
import { listen } from "../../acme-orders/server/src/http/http-server.mts";
import { createLogger, silentLogger } from "../../acme-orders/server/src/log/logger.mts";

function order(ref: string): SupplierOrder {
  return {
    ref,
    tenantId: "t1",
    currency: "EUR",
    lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }],
  };
}

if (process.argv[2] === "bad") {
  try {
    createApp({ repository: createFakeRepository(), logger: silentLogger, prefix: "v1" });
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    console.log(`${error.name}: ${error.message}`);
  }
} else if (process.argv[2] === "two") {
  const logger = createLogger({
    sink(line) {
      const row = JSON.parse(line) as Record<string, unknown>;
      if (row["msg"] === "access") return;
      const { level, msg, code, status } = row;
      console.log(`  log ${level} ${msg} ${code ?? ""} ${status ?? ""}`.trimEnd());
    },
  });
  const a = createApp({
    repository: createFakeRepository(["PO-1", "PO-2", "PO-3"].map(order)),
    logger,
    prefix: "/v1",
  });
  const b = createApp({ repository: createFakeRepository([order("PO-9")]), logger });
  await listen(http.createServer(a), Number(process.env["PORT_A"]));
  await listen(http.createServer(b), Number(process.env["PORT_B"]));
} else {
  throw new Error("usage: lab-b-server.mts two|bad");
}
