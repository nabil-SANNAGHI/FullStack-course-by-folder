// file: acme-orders/server/bin/serve-cluster.mts
// Usage: node --env-file-if-exists=.env server/bin/serve-cluster.mts [--workers N]
// One primary and WORKERS workers (default 1: the store is per process, Section 4.9.9)
// sharing one port. Exit 2: invalid configuration; exit 1: a crash loop. No shutdown
// handling: see Chapter 4.11.
import cluster from "node:cluster";
import { writeSync } from "node:fs";
import os from "node:os";
import { parseArgs } from "node:util";
import { runPrimary, workerCount } from "../src/cluster/cluster-main.mts";
import { createRestartPolicy } from "../src/cluster/restart-policy.mts";
import { startWorker } from "../src/cluster/worker-main.mts";
import { ConfigError } from "../src/config.mts";
import { createLogger } from "../src/log/logger.mts";
import {
  EXIT_CONFIG,
  EXIT_FAILURE,
  installProcessHandlers,
} from "../src/process-handlers.mts";

if (cluster.isPrimary) {
  const { values } = parseArgs({ options: { workers: { type: "string" } } });
  let workers: number;
  try {
    const text = values.workers ?? process.env["WORKERS"];
    workers = workerCount(text, os.availableParallelism());
  } catch (error) {
    if (!(error instanceof ConfigError)) throw error;
    writeSync(2, `${error.message}\n`);
    process.exit(EXIT_CONFIG);
  }
  const log = createLogger({ sink: (line) => void writeSync(1, `${line}\n`) })
    .child({ role: "primary" });
  installProcessHandlers({ log });
  runPrimary({
    cluster,
    workers,
    policy: createRestartPolicy({ maxRestarts: 5, windowMs: 60_000, backoffMs: 200 }),
    log,
    onGiveUp: (reason) =>
      process.exit(reason === "invalid configuration" ? EXIT_CONFIG : EXIT_FAILURE),
  });
} else {
  await startWorker(process.env);
}
