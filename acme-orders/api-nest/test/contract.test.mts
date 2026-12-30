// file: acme-orders/api-nest/test/contract.test.mts
import { describeOrderApi } from "../../api-contract/order-api.suite.mts";
import { openTempStore } from "../../api-contract/store-fixture.mts";
import { listen } from "../../server/src/http/http-server.mts";
import { createNestHost } from "../src/nest-host.mts";
import { TOKEN } from "./helpers.mts";
import { bearer } from "./pipeline-helpers.mts";

// The same suite as the two servers run, against the Nest app: the cases that need
// the request pipeline of Chapter 5.5 are skipped, each with its reason. The routes
// are guarded now (Section 5.5.11), so every request carries the stub token.
describeOrderApi("Nest app", async (scenario) => {
  const fixture = await openTempStore(scenario);
  const host = createNestHost({ API_TOKEN: TOKEN });
  const server = await host.createServer(fixture.options);
  const port = await listen(server);
  return {
    url: `http://127.0.0.1:${port}`,
    async close() {
      server.closeAllConnections();
      server.close();
      await host.close();
      await fixture.dispose();
    },
  };
}, { list: true, pipeline: false, headers: bearer });
