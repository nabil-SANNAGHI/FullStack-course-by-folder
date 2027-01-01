// file: examples/5.2/headers-swallowed.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { ErrorRequestHandler, Request, Response } from "express";

type Variant = [string, ErrorRequestHandler];
const swallow: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  try {
    res.status(500).json({ error: String(err) });
  } catch (error) {
    console.log(`  handler caught ${(error as NodeJS.ErrnoException).code}`);
  }
};
const delegate: ErrorRequestHandler = (err: unknown, _req, res, next) => {
  if (res.headersSent) return next(err);
  res.status(500).json({ error: String(err) });
};
const variants: Variant[] = [
  ["answers without a check", swallow],
  ["delegates", delegate],
];

for (const [label, handler] of variants) {
  const app = express();
  app.set("env", "test"); // keeps the final handler from logging
  app.get("/late", (_req: Request, res: Response) => {
    res.write("partial");
    throw new Error("after write");
  });
  app.use(handler);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  let seen: string;
  try {
    const res = await fetch(`http://127.0.0.1:${port}/late`, {
      signal: AbortSignal.timeout(1500),
    });
    seen = `status ${res.status}, body ${JSON.stringify(await res.text())}`;
  } catch (error) {
    const { name, cause } = error as Error;
    seen = name === "TimeoutError"
      ? "no end of body in 1500 ms"
      : `fetch failed: ${(cause as Error).message}`;
  }
  console.log(`${label}: ${seen}`);
  server.closeAllConnections();
  server.close();
  await once(server, "close");
}
