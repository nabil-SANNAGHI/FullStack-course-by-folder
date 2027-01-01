// file: acme-orders/api-express/bin/serve-express.mts
// Usage: node --env-file-if-exists=.env api-express/bin/serve-express.mts [--dir D]
//   [--port P]
// The container's entry point of Section 4.11.12 with the Express server in it: the
// same startApp, probes, drain and exit codes (0 clean stop, 1 crash, 2 configuration).
// One process: WORKERS is not read (a cluster is Chapter 4.9's, over any server).
import { writeSync } from "node:fs";
import { parseArgs } from "node:util";
import { startApp } from "../../server/src/app/start-app.mts";
import { ConfigError } from "../../server/src/config.mts";
import { createLogger } from "../../server/src/log/logger.mts";
import {
  EXIT_CONFIG,
  installProcessHandlers,
} from "../../server/src/process-handlers.mts";
import { createExpressServer } from "../src/http-server.mts";

const { values } = parseArgs({
  options: { dir: { type: "string" }, port: { type: "string" } },
});
const env: Record<string, string | undefined> = { ...process.env };
if (values.dir !== undefined) env["DATA_DIR"] = values.dir;
if (values.port !== undefined) env["PORT"] = values.port;

// A configuration error names variables, never a value; the process ends with exit 2.
function refuse(error: unknown): never {
  if (!(error instanceof ConfigError)) throw error;
  writeSync(2, `${error.message}\n`);
  process.exit(EXIT_CONFIG);
}

// The crash logger writes synchronously: a line still queued would be lost at exit.
const crashLog = createLogger({ sink: (line) => void writeSync(1, `${line}\n`) });
installProcessHandlers({ log: crashLog });

await startApp(env, { signals: true, createServer: createExpressServer }).catch(refuse);
