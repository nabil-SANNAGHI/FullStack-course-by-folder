// file: acme-orders/server/bin/serve-prod.mts
// Usage: node --env-file-if-exists=.env server/bin/serve-prod.mts
// The container's entry point (Section 4.11.12). WORKERS unset: one process. WORKERS=n:
// a cluster, whose primary stops its workers on SIGTERM or SIGINT. Exit 0: a clean stop;
// exit 1: a crash, a crash loop or a forced stop; exit 2: invalid configuration. It
// listens on HOST (default 127.0.0.1; the image sets 0.0.0.0).
import cluster from "node:cluster";
import { writeSync } from "node:fs";
import os from "node:os";
import { startApp } from "../src/app/start-app.mts";
import { runPrimary, workerCount } from "../src/cluster/cluster-main.mts";
import { createRestartPolicy } from "../src/cluster/restart-policy.mts";
import { stopCluster } from "../src/cluster/cluster-stop.mts";
import { ConfigError } from "../src/config.mts";
import { createLogger } from "../src/log/logger.mts";
import {
  EXIT_CONFIG,
  EXIT_FAILURE,
  installProcessHandlers,
} from "../src/process-handlers.mts";
import { createShutdown } from "../src/shutdown/shutdown.mts";
import { loadShutdownConfig } from "../src/shutdown/shutdown-config.mts";

// A configuration error names variables, never a value; the process ends with exit 2.
function refuse(error: unknown): never {
  if (!(error instanceof ConfigError)) throw error;
  writeSync(2, `${error.message}\n`);
  process.exit(EXIT_CONFIG);
}

// The crash logger writes synchronously: a line still queued would be lost at exit.
const crashLog = createLogger({ sink: (line) => void writeSync(1, `${line}\n`) });
installProcessHandlers({ log: crashLog });

if (cluster.isWorker || process.env["WORKERS"] === undefined) {
  // One process, or one worker of a cluster (which has no diagnostics endpoint: all
  // workers would bind its port).
  await startApp(process.env, { diag: cluster.isPrimary, signals: true }).catch(refuse);
} else {
  let workers: number;
  let timeoutMs: number;
  try {
    workers = workerCount(process.env["WORKERS"], os.availableParallelism());
    timeoutMs = loadShutdownConfig(process.env).SHUTDOWN_TIMEOUT_MS;
  } catch (error) {
    refuse(error);
  }
  const log = createLogger({ sink: (line) => void writeSync(1, `${line}\n`) })
    .child({ role: "primary" });
  const stopRestarts = runPrimary({
    cluster,
    workers,
    policy: createRestartPolicy({ maxRestarts: 5, windowMs: 60_000, backoffMs: 200 }),
    log,
    onGiveUp: (reason) =>
      process.exit(reason === "invalid configuration" ? EXIT_CONFIG : EXIT_FAILURE),
  });
  // The workers have their own deadline of timeoutMs and report a forced exit themselves.
  // The primary waits one slack longer to SIGKILL a worker that did not exit, and one
  // more for its own coordinator, a net under stopCluster.
  const slackMs = 1_000;
  createShutdown({
    timeoutMs: timeoutMs + 2 * slackMs,
    log,
    exit: process.exit,
    steps: [{
      name: "workers",
      run: async () => {
        const result = await stopCluster({
          cluster,
          stopRestarts,
          timeoutMs: timeoutMs + slackMs,
          log,
        });
        if (result.killed > 0 || result.failed > 0) throw new Error("not a clean stop");
      },
    }],
  }).installSignals();
}
