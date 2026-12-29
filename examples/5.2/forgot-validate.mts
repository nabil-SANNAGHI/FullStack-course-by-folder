// file: examples/5.2/forgot-validate.mts
// POST /v1/returns has the right type argument and no validate: it compiles, runs and
// accepts a text where the type says number.
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { buildApp } from "./returns-app.mts";

const server = buildApp(true).listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;
try {
  for (const path of ["/v1/orders", "/v1/returns"]) {
    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      method: "POST",
      body: '{"ref":"PO-1","qty":"2"}',
      headers: { "content-type": "application/json" },
    });
    console.log(`POST ${path}`.padEnd(17), res.status, await res.text());
  }
} finally {
  server.close();
  await once(server, "close");
}
