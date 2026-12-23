// file: acme-orders/server/src/cluster/worker-main.mts
// One cluster worker (Section 4.9.8): its own configuration, its own logger and
// handlers, its own store. It repeats the wiring of bin/serve.mts rather than editing
// that closed file; the duplication is a cost, and a shared function would remove it.
import cluster from "node:cluster";
import { createReadStream, writeSync } from "node:fs";
import path from "node:path";
import { ConfigError, describeConfig, loadConfig } from "../config.mts";
import type { Config } from "../config.mts";
import { ServerEvents, withEvents } from "../events/server-events.mts";
import { createOrderServer, listen } from "../http/http-server.mts";
import { createLogger, stdoutSink } from "../log/logger.mts";
import { EXIT_CONFIG, installProcessHandlers } from "../process-handlers.mts";
import { LOG_NAME, openOrderStore } from "../store/file-store.mts";

export async function startWorker(
  env: Readonly<Record<string, string | undefined>>,
): Promise<void> {
  let config: Config;
  try {
    config = loadConfig(env);
  } catch (error) {
    if (!(error instanceof ConfigError)) throw error;
    writeSync(2, `${error.message}\n`); // the variable names, never a value
    process.exit(EXIT_CONFIG); // the primary does not restart this (Section 4.9.8)
  }

  // Every line of this worker says which worker and which process wrote it.
  const who = { worker: cluster.worker?.id, pid: process.pid };
  const crashLog = createLogger({ sink: (line) => void writeSync(1, `${line}\n`) });
  installProcessHandlers({ log: crashLog.child(who) });

  const log = createLogger({ sink: stdoutSink(), level: config.LOG_LEVEL }).child(who);
  const events = new ServerEvents();
  events.on("order.stored", (e) => log.info("order stored", { ref: e.ref }));
  const store = withEvents(await openOrderStore(config.DATA_DIR), events);
  const server = createOrderServer({
    store,
    exportLines: () => createReadStream(path.join(config.DATA_DIR, LOG_NAME)),
    logger: log,
    bodyLimit: config.BODY_LIMIT_BYTES,
    headersTimeout: config.HEADERS_TIMEOUT_MS,
    requestTimeout: config.REQUEST_TIMEOUT_MS,
    keepAliveTimeout: config.KEEP_ALIVE_TIMEOUT_MS,
    checkIntervalMs: config.CHECK_INTERVAL_MS,
  });
  const port = await listen(server, config.PORT);
  log.info("listening", { port, config: describeConfig(config) });
}
