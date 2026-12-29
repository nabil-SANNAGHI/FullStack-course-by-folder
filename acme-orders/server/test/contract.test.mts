// file: acme-orders/server/test/contract.test.mts
import { describeOrderApi } from "../../api-contract/order-api.suite.mts";
import { openTempStore } from "../../api-contract/store-fixture.mts";
import { createOrderServer, listen } from "../src/http/http-server.mts";

// The Part 04 server is the baseline: the suite defines "the same API".
describeOrderApi("Part 04 server", async (scenario) => {
  const fixture = await openTempStore(scenario);
  const server = createOrderServer(fixture.options);
  const port = await listen(server);
  return {
    url: `http://127.0.0.1:${port}`,
    async close() {
      server.closeAllConnections();
      server.close();
      await fixture.dispose();
    },
  };
});
