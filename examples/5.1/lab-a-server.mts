// file: examples/5.1/lab-a-server.mts
// Section 5.1.11's demo server: the Part 04 server or the Express app of Lab A over a
// real file store in the temporary folder, on the port in PORT. Lab B adds the real
// entry point (bin/serve-express.mts); this one exists only for lab-a-demo.sh.
// Usage: PORT=3701 node examples/5.1/lab-a-server.mts express|part04
import http from "node:http";
import { openTempStore } from "../../acme-orders/api-contract/store-fixture.mts";
import { createExpressApp } from "../../acme-orders/api-express/src/app.mts";
import {
  createOrderServer,
  listen,
} from "../../acme-orders/server/src/http/http-server.mts";

const which = process.argv[2];
if (which !== "express" && which !== "part04") {
  throw new Error("usage: lab-a-server.mts express|part04");
}
const port = Number(process.env["PORT"]);
const { options } = await openTempStore();
const server = which === "express"
  ? http.createServer(createExpressApp(options))
  : createOrderServer(options);
await listen(server, port);
