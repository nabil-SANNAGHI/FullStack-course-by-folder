// file: acme-orders/server/bin/serve-diag.mts
// Usage: DIAG_ENABLED=true DIAG_TOKEN=... node server/bin/serve-diag.mts
// The order server (4.9's startWorker, one process) and, only when DIAG_ENABLED is true,
// the diagnostics endpoint on 127.0.0.1 (Section 4.10.11). One process: a cluster worker
// would bind the same diagnostics port (Section 4.9.7). Exit 2: invalid configuration.
// No shutdown handling: see Chapter 4.11.
import { writeSync } from "node:fs";
import { startWorker } from "../src/cluster/worker-main.mts";
import { ConfigError } from "../src/config.mts";
import { describeDiagConfig, loadDiagConfig } from "../src/diag/diag-config.mts";
import type { DiagConfig } from "../src/diag/diag-config.mts";
import { startDiagServer } from "../src/diag/diag-server.mts";
import { createMemorySampler } from "../src/diag/memory-sampler.mts";
import { createSnapshotTrigger } from "../src/diag/snapshot-trigger.mts";
import { startLoopProbe } from "../src/loop-probe.mts";
import { createLogger, stdoutSink } from "../src/log/logger.mts";
import { EXIT_CONFIG } from "../src/process-handlers.mts";

let diag: DiagConfig;
try {
  diag = loadDiagConfig(process.env); // first: a bad value must stop before any listen
} catch (error) {
  if (!(error instanceof ConfigError)) throw error;
  writeSync(2, `${error.message}\n`); // the variable names, never a value
  process.exit(EXIT_CONFIG);
}

await startWorker(process.env);

const { DIAG_TOKEN: token, SNAPSHOT_DIR: dir } = diag;
if (diag.DIAG_ENABLED && token !== undefined && dir !== undefined) {
  const log = createLogger({ sink: stdoutSink() }).child({ role: "diag" });
  const { port } = await startDiagServer(
    {
      token,
      sampler: createMemorySampler({ intervalMs: 5_000, capacity: 120 }),
      trigger: createSnapshotTrigger({
        dir,
        maxFiles: diag.SNAPSHOT_MAX_FILES,
        minIntervalMs: diag.SNAPSHOT_MIN_INTERVAL_MS,
        maxHeapBytes: diag.SNAPSHOT_MAX_HEAP_MB * 1_048_576,
      }),
      loop: startLoopProbe(),
      logger: log,
    },
    diag.DIAG_PORT,
  );
  log.info("diagnostics listening", { port, config: describeDiagConfig(diag) });
}
