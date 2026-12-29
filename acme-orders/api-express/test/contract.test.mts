// file: acme-orders/api-express/test/contract.test.mts
import http from "node:http";
import { describeOrderApi } from "../../api-contract/order-api.suite.mts";
import { openTempStore } from "../../api-contract/store-fixture.mts";
import { listen } from "../../server/src/http/http-server.mts";
import { createExpressApp } from "../src/app.mts";

// The same suite as server/test/contract.test.mts, against the Express app.
describeOrderApi("Express app", async (scenario) => {
  const fixture = await openTempStore(scenario);
  const server = http.createServer(createExpressApp(fixture.options));
  const port = await listen(server);
  return {
    url: `http://127.0.0.1:${port}`,
    async close() {
      server.closeAllConnections();
      server.close();
      await fixture.dispose();
    },
  };
}, { list: true });
