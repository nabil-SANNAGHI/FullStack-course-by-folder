// file: examples/5.2/clinic.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { Express, NextFunction, Request, RequestHandler, Response } from "express";
import * as z from "zod";
import { handleError } from "./handle-error-cut.mts";
import { validate } from "./validate-cut.mts";
import { createController } from "./compose/orders/controller.mts";
import { createOrdersRouter } from "./compose/orders/router.mts";
import { createService } from "./compose/orders/service.mts";
import { memoryRepository } from "./compose/repository.mts";

const log = (): void => {};
const boom = (): never => {
  throw new Error("db password is hunter2");
};
function threeParams(err: unknown, _req: Request, res: Response): void {
  handleError(res, err, log);
}
function fourParams(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  handleError(res, err, log);
}
function naive(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  try {
    res.status(500).json({ error: String(err) });
  } catch (error) {
    console.log(`  naive caught ${(error as NodeJS.ErrnoException).code}`);
  }
}

async function get(app: Express, path: string): Promise<string> {
  app.set("env", "test"); // keeps the final handler from logging
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  try {
    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      signal: AbortSignal.timeout(1500),
    });
    const body = await res.text();
    const text = /<pre>(.*?)(<br>|<\/pre>)/.exec(body)?.[1] ?? body.slice(0, 48);
    return `${res.status} ${res.headers.get("content-type")?.split(";")[0]} ${text}`;
  } catch (error) {
    const { name, cause } = error as Error;
    return name === "TimeoutError" ? "no end of body in 1500 ms"
      : `fetch failed: ${(cause as Error).message}`;
  } finally {
    server.closeAllConnections();
    server.close();
    await once(server, "close");
  }
}

// INTERNAL (Section 5.1.10): the layer list and each handler's length.
type Layer = { name: string; handle: { length: number } };
const peek = (app: Express): string =>
  (app.router.stack as unknown as Layer[])
    .map((layer) => `${layer.name}/${layer.handle.length}`).join(" ");
const routes = (app: Express): string =>
  (app.router as unknown as { listRoutes(): { path: string }[] })
    .listRoutes().map((entry) => entry.path).join(" ") || "(none)";

console.log("a. the error handler never runs");
for (const [label, handler, first] of [
  ["three parameters", threeParams, false],
  ["mounted first", fourParams, true],
  ["four, last", fourParams, false],
] as const) {
  const app = express();
  if (first) app.use(handler);
  app.get("/boom", boom);
  if (!first) app.use(handler);
  console.log(`  ${label.padEnd(16)} ${peek(app)}`);
  console.log(`  ${" ".repeat(16)} /boom ${await get(app, "/boom")}`);
  if (!first && handler === fourParams) console.log(`  routes: ${routes(app)}`);
}

console.log("b. the client hangs after a failure");
for (const [label, handler] of [["naive", naive], ["handleError", fourParams]] as const) {
  const app = express();
  app.get("/late", (_req: Request, res: Response) => {
    res.write("partial");
    throw new Error("after write");
  });
  app.use(handler);
  console.log(`  ${label.padEnd(12)} ${await get(app, "/late")}`);
}

console.log("c. ?limit=1&limit=2");
const rows = ["A-1", "A-2", "A-3"];
const query = z.object({
  limit: z.string().regex(/^\d{1,3}$/).transform(Number).pipe(z.int().min(1)),
});
for (const checked of [false, true]) {
  const app = express();
  if (checked) app.use("/orders", validate({ query }) as unknown as RequestHandler);
  app.get("/orders", (req: Request, res: Response) => {
    const limit = Number(req.query.limit);
    res.json({ limit: req.query.limit, items: rows.slice(0, limit) });
  });
  app.use(fourParams);
  const label = checked ? "schema" : "none  ";
  console.log(`  ${label} ${await get(app, "/orders?limit=1&limit=2")}`);
}

console.log("d. a prefix without a slash");
const service = createService(memoryRepository([{ ref: "A-1", qty: 1 }]));
const router = createOrdersRouter(createController(service));
for (const prefix of ["v1", "/v1"]) {
  const app = express();
  app.use(prefix, router);
  console.log(`  "${prefix}" /v1/orders/A-1 ${await get(app, "/v1/orders/A-1")}`);
}

console.log("e. throw null");
const nul = express();
nul.get("/null", () => {
  throw null;
});
nul.use(fourParams);
console.log(`  ${await get(nul, "/null")}`);
