// file: acme-orders/server/test/fixtures/stuck-app.mts
// A child process for start-app.test.mts (Section 4.11.12); no other code imports it.
// startApp with a last step that never ends and holds nothing: after the store step is
// done, no handle of its own keeps the process alive. Its logger writes the lines; the
// "listening" line carries the port. DATA_DIR, API_TOKEN and the shutdown variables
// come from the environment.
import { startApp } from "../../src/app/start-app.mts";

await startApp(process.env, {
  port: 0,
  signals: true,
  extraSteps: [{ name: "stuck", run: () => new Promise<void>(() => {}) }],
});
