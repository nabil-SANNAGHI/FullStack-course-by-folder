// file: acme-orders/server/test/fixtures/leaky-server.mts
// Usage: LEAK_PORT=3685 LEAK_VARIANT=leaky DIAG_ENABLED=true DIAG_PORT=3686 \
//        DIAG_TOKEN=... node server/test/fixtures/leaky-server.mts
// The process of examples/4.10/lab-b-demo.sh (Section 4.10.12), used by nothing else:
// GET /leak/<shape> runs one request of the fixture, and Lab A's diagnostics endpoint
// listens beside it. It is not the order server, and no route is added to that one.
import http from "node:http";
import { ConfigError } from "../../src/config.mts";
import { loadDiagConfig } from "../../src/diag/diag-config.mts";
import type { DiagConfig } from "../../src/diag/diag-config.mts";
import { startDiagServer } from "../../src/diag/diag-server.mts";
import { createMemorySampler } from "../../src/diag/memory-sampler.mts";
import { createSnapshotTrigger } from "../../src/diag/snapshot-trigger.mts";
import { listen } from "../../src/http/http-server.mts";
import { startLoopProbe } from "../../src/loop-probe.mts";
import { createLogger, stdoutSink } from "../../src/log/logger.mts";
import { handle, SHAPES } from "./leaky-handlers.mts";
import type { Shape, Variant } from "./leaky-handlers.mts";

let diag: DiagConfig;
try {
  diag = loadDiagConfig(process.env);
} catch (error) {
  if (!(error instanceof ConfigError)) throw error;
  process.stderr.write(`${error.message}\n`);
  process.exit(2);
}
const variant: Variant = process.env["LEAK_VARIANT"] === "fixed" ? "fixed" : "leaky";
const log = createLogger({ sink: stdoutSink() }).child({ role: "leaky-demo" });

let served = 0;
const app = http.createServer((req, res) => {
  const shape = /^\/leak\/(\w+)$/.exec(req.url ?? "")?.[1] as Shape | undefined;
  if (req.method !== "GET" || shape === undefined || !SHAPES.includes(shape)) {
    res.writeHead(404).end();
    return;
  }
  handle(shape, variant, served++);
  res.writeHead(204).end();
});
const appPort = await listen(app, Number(process.env["LEAK_PORT"] ?? 0));
log.info("leaky app listening", { port: appPort, variant });

const { DIAG_TOKEN: token, SNAPSHOT_DIR: dir } = diag;
if (diag.DIAG_ENABLED && token !== undefined && dir !== undefined) {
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
  log.info("diagnostics listening", { port });
}
