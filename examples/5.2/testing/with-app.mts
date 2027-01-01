// file: examples/5.2/testing/with-app.mts
// Runs an app on port 0 and closes it when the test ends, also if the test fails.
import type { TestContext } from "node:test";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { Express } from "express";

export async function withApp(t: TestContext, app: Express): Promise<string> {
  const server: Server = app.listen(0, "127.0.0.1");
  t.after(async () => {
    server.closeAllConnections();
    server.close();
    await once(server, "close");
  });
  await once(server, "listening");
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}
