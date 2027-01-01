// file: acme-orders/api-nest/bin/serve-nest.mts
// Usage: node --env-file-if-exists=.env api-nest/dist/api-nest/bin/serve-nest.mjs
//   [--dir D] [--port P]   (compiled by `npm run build:nest`: Section 5.3.3)
// serve-express.mts with Nest in it: the same startApp, probes, drain and exit codes
// (0 clean stop, 1 crash, 2 configuration). The extra step closes the Nest app after
// the store step, so the lifecycle hooks of Section 5.3.9 run at shutdown.
import { writeSync } from "node:fs";
import { parseArgs } from "node:util";
import { startApp } from "../../server/src/app/start-app.mts";
import { ConfigError } from "../../server/src/config.mts";
import { createLogger } from "../../server/src/log/logger.mts";
import {
  EXIT_CONFIG,
  installProcessHandlers,
} from "../../server/src/process-handlers.mts";
import { createNestHost } from "../src/nest-host.mts";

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

const host = createNestHost(env);
const app = await startApp(env, {
  signals: true,
  createServer: host.createServer,
  extraSteps: [{ name: "nest", run: () => host.close() }],
}).catch(refuse);
host.attach(app.health);
