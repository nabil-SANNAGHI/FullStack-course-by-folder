// file: examples/5.2/two-versions.mts
// One service, two controllers, one router factory, two mounts. The probe, the catch-all
// 404 and the error handler sit outside the prefixes; the handler logs the original URL.
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { ErrorRequestHandler } from "express";
import { createController } from "./compose/orders/controller.mts";
import { createOrdersRouter } from "./compose/orders/router.mts";
import { createService } from "./compose/orders/service.mts";
import { memoryRepository } from "./compose/repository.mts";

const service = createService(memoryRepository([{ ref: "A-1", qty: 1 }]));
const v1 = createController(service);
const v2 = {
  ...v1,
  show: (req, res) => void res.json({ data: service.get(req.params.ref) }),
} satisfies typeof v1;

const edge: ErrorRequestHandler = (_err: unknown, req, res, _next) => {
  console.log(`log: original ${req.originalUrl} base "${req.baseUrl}" url ${req.url}`);
  res.status(400).json({ error: "rejected" });
};

const app = express();
app.get("/livez", (_req, res) => void res.json({ ok: true }));
app.use(express.json());
app.use("/v1", createOrdersRouter(v1));
app.use("/v2", createOrdersRouter(v2));
app.use((_req, res) => void res.status(404).json({ error: "no route" }));
app.use(edge);

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
try {
  const { port } = server.address() as AddressInfo;
  const calls: [string, RequestInit?][] = [
    ["/livez"], ["/v1/orders/A-1"], ["/v2/orders/A-1"], ["/v3/orders/A-1"],
    ["/v2/orders", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ ref: "B-1", qty: "many" }) }],
  ];
  for (const [path, init] of calls) {
    const res = await fetch(`http://127.0.0.1:${port}${path}`, init);
    console.log(`${init?.method ?? "GET"} ${path} ${res.status} ${await res.text()}`);
  }
} finally {
  server.close();
  await once(server, "close");
}
