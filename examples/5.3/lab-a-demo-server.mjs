// file: examples/5.3/lab-a-demo-server.mjs
// Section 5.3.11's demo server: a few lines of HTTP glue over the compiled Lab A
// application (npm run build:nest first). Lab A has no controller, so this file is the
// only thing that listens. It reads PORT, API_TOKEN, DATA_DIR and LOG_LEVEL from the
// environment (AppModule's CONFIG does), writes the log rows to the standard output,
// and closes the application on SIGTERM. Usage: PORT=3713 node lab-a-demo-server.mjs
import http from "node:http";
import { createRequire } from "node:module";

// the same @nestjs/core copy that the compiled application loads
const require = createRequire(new URL("../../acme-orders/package.json", import.meta.url));
const { NestFactory } = require("@nestjs/core");
const dist = "../../acme-orders/api-nest/dist/api-nest/src";
const { AppModule } = await import(`${dist}/app.module.mjs`);
const { OrdersService } = await import(`${dist}/orders/orders.service.mjs`);

let app;
try {
  app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
    abortOnError: false,
  });
} catch (error) {
  console.log(`start failed: ${error.name}: ${error.message}`);
  process.exit(1);
}
const orders = app.get(OrdersService);

const server = http.createServer(async (req, res) => {
  const reply = (status, body) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(body));
  };
  const ref = /^\/orders\/([^/]+)$/.exec(req.url ?? "")?.[1];
  if (req.method === "GET" && ref !== undefined) {
    const found = orders.find(decodeURIComponent(ref));
    return found === undefined ? reply(404, { error: "not found" }) : reply(200, found);
  }
  if (req.method === "POST" && req.url === "/orders") {
    let text = "";
    for await (const chunk of req) text += chunk;
    let raw;
    try {
      raw = JSON.parse(text);
    } catch {
      return reply(400, { error: "not JSON" });
    }
    const result = await orders.place(raw);
    return result.ok ? reply(201, result) : reply(400, result);
  }
  reply(404, { error: "no route" });
});
const port = Number(process.env.PORT);
await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));
console.log("listening");
process.on("SIGTERM", async () => {
  server.close();
  await app.close();
  process.exit(0);
});
