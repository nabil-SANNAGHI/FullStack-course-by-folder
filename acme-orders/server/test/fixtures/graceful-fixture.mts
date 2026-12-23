// file: acme-orders/server/test/fixtures/graceful-fixture.mts
// A child process for shutdown-signal.test.mts (Section 4.11.11); no other code imports
// it. A real order server on port 0 with probes and the coordinator. Its first stdout
// line is {"port":N}; the logger writes the others. SHUTDOWN_TIMEOUT_MS,
// READINESS_GRACE_MS and DATA_DIR come from the environment; PORT (default 0, any free
// port) is set only by the demo, examples/4.11/lab-a-demo.sh, never by a test.
import { Readable } from "node:stream";
import { setTimeout as sleep } from "node:timers/promises";
import { createOrderServer, listen } from "../../src/http/http-server.mts";
import { drainServer } from "../../src/http/drain.mts";
import { createHealth, withProbes } from "../../src/http/probes.mts";
import { createLogger, stdoutSink } from "../../src/log/logger.mts";
import { createShutdown } from "../../src/shutdown/shutdown.mts";
import { loadShutdownConfig } from "../../src/shutdown/shutdown-config.mts";
import { openOrderStore } from "../../src/store/file-store.mts";

const config = loadShutdownConfig(process.env);
const log = createLogger({ sink: stdoutSink() });
const store = await openOrderStore(process.env["DATA_DIR"] ?? "");
const server = createOrderServer({
  store,
  exportLines: () => Readable.from([]),
  logger: log,
  keepAliveTimeout: 60_000, // so only the drain can close an idle socket
});
const health = createHealth();
withProbes(server, health);

const shutdown = createShutdown({
  timeoutMs: config.SHUTDOWN_TIMEOUT_MS,
  log,
  exit: process.exit,
  steps: [
    {
      name: "not ready",
      run: async (signal) => {
        health.markDraining();
        await sleep(config.READINESS_GRACE_MS, undefined, { signal });
      },
    },
    {
      name: "drain",
      run: async (signal) => {
        const result = await drainServer(server, {
          timeoutMs: config.SHUTDOWN_TIMEOUT_MS,
          signal,
        });
        log.info("drained", { ...result });
      },
    },
    { name: "store", run: () => store.close() },
  ],
});
shutdown.installSignals();

const port = await listen(server, Number(process.env["PORT"] ?? 0));
health.markReady();
process.stdout.write(`${JSON.stringify({ port })}\n`);
