// file: acme-orders/server/src/app/start-app.mts
// The whole service as one function (Section 4.11.12): configuration, logger, store,
// order server with probes, the optional diagnostics endpoint, and the shutdown
// coordinator of Section 4.11.11 with its steps in the order of Section 4.11.4. It is
// the third copy of the wiring in bin/serve.mts and worker-main.mts, which stay as they
// were; a shared function would remove all three. Signal listeners only when asked.
import cluster from "node:cluster";
import { constants, createReadStream } from "node:fs";
import { access } from "node:fs/promises";
import type { Server } from "node:http";
import { isIP } from "node:net";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { ConfigError, describeConfig, loadConfig } from "../config.mts";
import { describeDiagConfig, loadDiagConfig } from "../diag/diag-config.mts";
import { startDiagServer } from "../diag/diag-server.mts";
import { createMemorySampler } from "../diag/memory-sampler.mts";
import type { SetTimer } from "../diag/memory-sampler.mts";
import { createSnapshotTrigger } from "../diag/snapshot-trigger.mts";
import { ServerEvents, withEvents } from "../events/server-events.mts";
import { drainServer } from "../http/drain.mts";
import { createOrderServer, listen } from "../http/http-server.mts";
import type { OrderServerOptions } from "../http/http-server.mts";
import { createHealth, withProbes } from "../http/probes.mts";
import type { Health } from "../http/probes.mts";
import { startLoopProbe } from "../loop-probe.mts";
import type { LoopProbe } from "../loop-probe.mts";
import { createLogger, stdoutSink } from "../log/logger.mts";
import type { Logger, Sink } from "../log/logger.mts";
import { createShutdown } from "../shutdown/shutdown.mts";
import type { Shutdown, Step } from "../shutdown/shutdown.mts";
import { loadShutdownConfig } from "../shutdown/shutdown-config.mts";
import { LOG_NAME, openOrderStore } from "../store/file-store.mts";
import type { OrderStore } from "../store/file-store.mts";

export interface StartOptions {
  readonly exit?: (code: number) => void; // process.exit; a test passes a recorder
  readonly sink?: Sink; // default stdout
  readonly port?: number; // beats PORT (a test passes 0: PORT itself starts at 1)
  readonly diag?: boolean; // false: no diagnostics endpoint (a cluster worker)
  readonly signals?: boolean; // true: SIGTERM and SIGINT start the shutdown (a launcher)
  readonly extraSteps?: readonly Step[]; // run after the store, before the flush
  readonly setSampleTimer?: SetTimer; // the memory sampler's timer; a test passes one
  readonly startLoop?: () => LoopProbe; // the event-loop probe; a test passes a stub
  // default createOrderServer; Part 05 passes an Express or Nest server
  readonly createServer?: (options: OrderServerOptions) => Server | Promise<Server>;
}

export interface App {
  readonly server: Server;
  readonly port: number;
  readonly diagPort: number | undefined;
  readonly store: OrderStore;
  readonly log: Logger;
  readonly health: Health;
  readonly shutdown: Shutdown;
}

// Every schema is read, so one error names every bad variable, never a value.
function loadAll(env: Readonly<Record<string, string | undefined>>) {
  const names: string[] = [];
  function attempt<T>(load: () => T): T | undefined {
    try {
      return load();
    } catch (error) {
      if (!(error instanceof ConfigError)) throw error;
      names.push(...error.names);
      return undefined;
    }
  }
  const app = attempt(() => loadConfig(env));
  const stop = attempt(() => loadShutdownConfig(env));
  const diag = attempt(() => loadDiagConfig(env));
  // The address to listen on: loopback unless a container sets HOST=0.0.0.0.
  const host = env["HOST"] ?? "127.0.0.1";
  if (isIP(host) === 0) names.push("HOST");
  if (app === undefined || stop === undefined || diag === undefined || names.length > 0) {
    throw new ConfigError(names);
  }
  return { app, stop, diag, host };
}

export async function startApp(
  env: Readonly<Record<string, string | undefined>>,
  options: StartOptions = {},
): Promise<App> {
  const { app, stop, diag, host } = loadAll(env);
  const { exit = process.exit, sink = stdoutSink(), diag: withDiag = true } = options;
  const { setSampleTimer: setTimer, startLoop = startLoopProbe } = options;
  // Every line says which worker and which process wrote it.
  const who = { worker: cluster.worker?.id, pid: process.pid };
  const log = createLogger({ sink, level: app.LOG_LEVEL }).child(who);

  const events = new ServerEvents();
  events.on("order.stored", (e) => log.info("order stored", { ref: e.ref }));
  const store = withEvents(await openOrderStore(app.DATA_DIR), events);
  const server = await (options.createServer ?? createOrderServer)({
    store,
    exportLines: () => createReadStream(path.join(app.DATA_DIR, LOG_NAME)),
    logger: log,
    bodyLimit: app.BODY_LIMIT_BYTES,
    headersTimeout: app.HEADERS_TIMEOUT_MS,
    requestTimeout: app.REQUEST_TIMEOUT_MS,
    keepAliveTimeout: app.KEEP_ALIVE_TIMEOUT_MS,
    checkIntervalMs: app.CHECK_INTERVAL_MS,
  });
  const health = createHealth();
  // Readiness asks what this instance needs to serve (Section 4.11.6): orders are
  // appended to a file, so a data directory that is gone or read-only is "not ready".
  health.check("data directory", () =>
    access(app.DATA_DIR, constants.W_OK).then(() => true, () => false));
  withProbes(server, health);
  const port = await listen(server, options.port ?? app.PORT, host);

  // The coordinator's own timer is unref'd (Section 4.11.11): a step that holds no
  // handle would let the process end with code 0 and no exit call. This ref'd timer
  // holds the process until exit runs; exit runs after the deadline at the latest.
  let held: NodeJS.Timeout | undefined;
  const steps: Step[] = [
    {
      name: "not ready",
      run: async (signal) => {
        held = setInterval(() => {}, 1_000_000);
        health.markDraining();
        await sleep(stop.READINESS_GRACE_MS, undefined, { signal });
      },
    },
  ];

  const { DIAG_TOKEN: token, SNAPSHOT_DIR: dir } = diag;
  let diagPort: number | undefined;
  if (withDiag && diag.DIAG_ENABLED && token !== undefined && dir !== undefined) {
    const diagLog = log.child({ role: "diag" });
    const sampler = createMemorySampler({
      intervalMs: 5_000,
      capacity: 120,
      ...(setTimer === undefined ? {} : { setTimer }),
    });
    const loop = startLoop();
    const trigger = createSnapshotTrigger({
      dir,
      maxFiles: diag.SNAPSHOT_MAX_FILES,
      minIntervalMs: diag.SNAPSHOT_MIN_INTERVAL_MS,
      maxHeapBytes: diag.SNAPSHOT_MAX_HEAP_MB * 1_048_576,
    });
    const endpoint = await startDiagServer(
      { token, sampler, trigger, loop, logger: diagLog },
      diag.DIAG_PORT,
    );
    diagPort = endpoint.port;
    const shown = describeDiagConfig(diag);
    diagLog.info("diagnostics listening", { port: diagPort, ...shown });
    steps.push({
      name: "diagnostics",
      run: async (signal) => {
        sampler.stop();
        loop.stop();
        await drainServer(endpoint.server, {
          timeoutMs: stop.SHUTDOWN_TIMEOUT_MS,
          signal,
        });
      },
    });
  }
  steps.push(
    {
      name: "drain",
      run: async (signal) => {
        const result = await drainServer(server, {
          timeoutMs: stop.SHUTDOWN_TIMEOUT_MS,
          signal,
        });
        log.info("drained", { ...result });
      },
    },
    { name: "store", run: () => store.close() },
    ...(options.extraSteps ?? []),
  );
  const shutdown = createShutdown({
    steps,
    timeoutMs: stop.SHUTDOWN_TIMEOUT_MS,
    log,
    exit: (code) => {
      clearInterval(held);
      exit(code);
    },
  });

  // Before the "listening" line: whoever reads it may signal at once, and a signal that
  // arrives before the listeners exist ends the process by default, with no shutdown.
  if (options.signals === true) shutdown.installSignals();
  health.markReady(); // last: the port is bound and the shutdown can run
  log.info("listening", { port, config: describeConfig(app) });
  return { server, port, diagPort, store, log, health, shutdown };
}
