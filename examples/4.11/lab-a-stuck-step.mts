// file: examples/4.11/lab-a-stuck-step.mts
// A step that never ends and holds no handle, under a 300 ms deadline. The deadline
// timer is unref'd, so nothing keeps the process alive: does exit() get called?
import { silentLogger } from "../../acme-orders/server/src/log/logger.mts";
import { createShutdown } from "../../acme-orders/server/src/shutdown/shutdown.mts";

const shutdown = createShutdown({
  steps: [{ name: "stuck", run: () => new Promise<void>(() => {}) }],
  timeoutMs: 300,
  log: silentLogger,
  exit: (code) => console.log(`exit(${code}) called`),
});
void shutdown.run("test");
console.log("run started");
