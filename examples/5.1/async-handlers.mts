// file: examples/5.1/async-handlers.mts
import { once } from "node:events";
import { createRequire } from "node:module";
import type { AddressInfo } from "node:net";
import express from "express";
import type { NextFunction, Request, Response } from "express";

const text = (value: unknown) => (value instanceof Error ? value.message : String(value));
process.on("unhandledRejection", (reason) => {
  console.log("  unhandledRejection:", text(reason));
});

const app = express();
app.get("/sync", () => {
  throw new Error("sync boom");
});
app.get("/async", async () => {
  throw new Error("async boom");
});
app.get("/undefined", () => Promise.reject(undefined));
// an error middleware has four parameters (Chapter 5.2); here it only reports
app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  res.status(500).send(`error middleware got: ${text(error)}`);
});

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;
const version = createRequire(import.meta.url)("express/package.json").version;
console.log("express", version);
try {
  for (const path of ["/sync", "/async", "/undefined"]) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}${path}`, {
        signal: AbortSignal.timeout(1000),
      });
      console.log(path.padEnd(11), res.status, await res.text());
    } catch (error) {
      console.log(path.padEnd(11), "no answer in 1000 ms:", (error as Error).name);
    }
  }
} finally {
  server.closeAllConnections();
  server.close();
  await once(server, "close");
}
