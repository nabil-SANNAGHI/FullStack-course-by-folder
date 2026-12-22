// file: acme-orders/server/bin/serve.mts
// Usage: node --env-file-if-exists=.env server/bin/serve.mts [--dir D] [--port P]
// Starts the order server from the environment (Section 4.8.3); a flag beats the
// environment. Exit 2: invalid configuration; exit 1: a crash (Section 4.5.10). It has
// no shutdown handling: see Chapter 4.11.
import { createReadStream, writeSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { ConfigError, describeConfig, loadConfig } from "../src/config.mts";
import type { Config } from "../src/config.mts";
import { ServerEvents, withEvents } from "../src/events/server-events.mts";
import { createOrderServer, listen } from "../src/http/http-server.mts";
import { createLogger, stdoutSink } from "../src/log/logger.mts";
import { EXIT_CONFIG, installProcessHandlers } from "../src/process-handlers.mts";
import { LOG_NAME, openOrderStore } from "../src/store/file-store.mts";

const { values } = parseArgs({
  options: { dir: { type: "string" }, port: { type: "string" } },
});
const env: Record<string, string | undefined> = { ...process.env };
if (values.dir !== undefined) env["DATA_DIR"] = values.dir;
if (values.port !== undefined) env["PORT"] = values.port;

let config: Config;
try {
  config = loadConfig(env);
} catch (error) {
  if (!(error instanceof ConfigError)) throw error;
  writeSync(2, `${error.message}\n`); // the variable names, never a value
  process.exit(EXIT_CONFIG);
}

// The crash logger writes synchronously: a line still queued would be lost at exit.
const crashLog = createLogger({ sink: (line) => void writeSync(1, `${line}\n`) });
installProcessHandlers({ log: crashLog });

const log = createLogger({ sink: stdoutSink(), level: config.LOG_LEVEL });
const events = new ServerEvents();
events.on("order.stored", (e) => log.info("order stored", { ref: e.ref }));
const store = withEvents(await openOrderStore(config.DATA_DIR), events);
// The export streams the raw log, superseded lines included.
const logFile = path.join(config.DATA_DIR, LOG_NAME);
const server = createOrderServer({
  store,
  exportLines: () => createReadStream(logFile),
  logger: log,
  bodyLimit: config.BODY_LIMIT_BYTES,
  headersTimeout: config.HEADERS_TIMEOUT_MS,
  requestTimeout: config.REQUEST_TIMEOUT_MS,
  keepAliveTimeout: config.KEEP_ALIVE_TIMEOUT_MS,
  checkIntervalMs: config.CHECK_INTERVAL_MS,
});
const port = await listen(server, config.PORT);
log.info("listening", { port, config: describeConfig(config) });
