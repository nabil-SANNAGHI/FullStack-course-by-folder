// file: acme-orders/api-nest/test/request-id.test.mts
// The request-id middleware of AppModule (Section 5.5.12): the filter test that Lab A
// could not write. The production host, over an in-memory store, on port 0.
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { test } from "node:test";
import { listen } from "../../server/src/http/http-server.mts";
import { createNestHost } from "../src/nest-host.mts";
import { TOKEN, memoryStore, order, rowsLogger } from "./helpers.mts";
import { bearer } from "./pipeline-helpers.mts";

const limit = { timeout: 30_000 };
const json = { "content-type": "application/json" };

test("every row of a request carries its id, on any path", limit, async (t) => {
  const { logger, rows } = rowsLogger();
  const host = createNestHost({ API_TOKEN: TOKEN });
  const server = await host.createServer({
    store: memoryStore(), exportLines: () => Readable.from([]), logger,
  });
  const port = await listen(server);
  t.after(async () => {
    server.closeAllConnections();
    server.close();
    await host.close();
  });
  const url = `http://127.0.0.1:${port}`;
  rows.length = 0; // the "api-nest ready" row belongs to no request
  const send = async (id: string, path: string, init: RequestInit = {}) => {
    const headers = { "x-request-id": id, ...init.headers };
    const res = await fetch(`${url}${path}`, { ...init, headers });
    assert.equal(res.headers.get("x-request-id"), id); // echoed, as the suite checks
    return res.status;
  };
  const statuses = [
    await send("req-ok", "/health"),
    await send("req-json", "/orders", {
      method: "POST", headers: { ...json, ...bearer }, body: "{",
    }),
    await send("req-401", `/orders/${order("PO-1").ref}`),
    await send("req-404", "/nowhere", { headers: bearer }),
  ];
  assert.deepEqual(statuses, [200, 400, 401, 404]);
  assert.deepEqual(rows.map((row) => [row["msg"], row["requestId"]]), [
    ["handled", "req-ok"],
    ["request rejected", "req-json"],
    ["request rejected", "req-401"],
    ["request rejected", "req-404"],
  ]);
});
