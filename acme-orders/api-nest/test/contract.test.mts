// file: acme-orders/api-nest/test/contract.test.mts
import assert from "node:assert/strict";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { test } from "node:test";
import { describeOrderApi } from "../../api-contract/order-api.suite.mts";
import { openTempStore } from "../../api-contract/store-fixture.mts";
import { listen } from "../../server/src/http/http-server.mts";
import { createNestHost } from "../src/nest-host.mts";
import { TOKEN } from "./helpers.mts";
import { bearer } from "./pipeline-helpers.mts";

// The same suite as the two servers run, against the Nest app, in full: 24 contract
// cases and the 5 auth cases. The routes are guarded (Section 5.5.11), so a request
// carries the stub token unless a case sends its own. Every case starts one app, so the
// last test counts the starts: a case that is skipped or no longer registered fails it.
let started = 0;

function prefixed(prefix: string, lines: (() => Readable) | undefined): Readable {
  const source = lines?.() ?? Readable.from([]);
  return Readable.from((async function* () {
    for await (const line of createInterface({ input: source })) {
      const row = JSON.parse(line) as { ref: string };
      yield `${JSON.stringify({ ...row, ref: prefix + row.ref })}\n`;
    }
  })());
}

describeOrderApi("Nest app", async (scenario) => {
  started++;
  const fixture = await openTempStore(scenario);
  const host = createNestHost({ API_TOKEN: TOKEN });
  // The suite's failing export is a stream of unprefixed lines: it stands in for the log
  // of tenant t-acme (the token the suite sends), so the lines carry that prefix.
  const { exportLines } = fixture.options;
  const options = scenario === "failing-export"
    ? { ...fixture.options, exportLines: () => prefixed("t-acme:", exportLines) }
    : fixture.options;
  const server = await host.createServer(options);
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
}, { list: true, auth: true, headers: bearer });

test("Nest app: all 29 cases of the suite ran, none skipped", () => {
  assert.equal(started, 29);
});
