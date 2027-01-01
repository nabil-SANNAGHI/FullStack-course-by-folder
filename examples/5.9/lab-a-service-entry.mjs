// file: examples/5.9/lab-a-service-entry.mjs
// The quote and audit service as its own process, for the demo of Section 5.9.11. The
// parent (lab-a-demo.mjs) forks it with the port to listen on; it starts the compiled
// service (`npm run build:nest`), tells the parent it is ready, answers "rows" with the
// audit rows once `count` of them exist, and closes and exits on "stop". It prints
// nothing: the parent prints.
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = path.resolve(import.meta.dirname, "../../acme-orders");
createRequire(path.join(root, "package.json"))("reflect-metadata");
const load = (file) => import(pathToFileURL(path.join(root, "api-nest/dist/api-nest", file)));
const { startService } = await load("src/quote/service.mjs");
const { createLogger } = await load("../server/src/log/logger.mjs");

const service = await startService(createLogger({ sink: () => {} }), {
  port: Number(process.env.SERVICE_PORT),
});
process.on("message", async (message) => {
  if (message.cmd === "rows") {
    await service.audit.until(message.count);
    process.send?.({ rows: service.audit.rows });
  } else if (message.cmd === "stop") {
    await service.close();
    process.exit(0);
  }
});
process.send?.({ ready: true });
