// file: examples/5.2/throw-or-next.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { ErrorRequestHandler, NextFunction, Request, Response } from "express";

const handled: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  const what = err instanceof Error ? err.message : String(err);
  res.status(500).json({ handled: what });
};

const app = express();
app.get("/sync", () => {
  throw new Error("sync throw");
});
app.get("/next", (_req: Request, _res: Response, next: NextFunction) => {
  next(new Error("next(err)"));
});
app.get("/async", async () => {
  await Promise.resolve();
  throw new Error("async throw");
});
app.get("/reject", () => Promise.reject(new Error("rejection")));
app.get("/text", () => {
  throw "a string";
});
app.get("/null", () => {
  throw null;
});
app.get("/next-null", (_req: Request, _res: Response, next: NextFunction) => {
  next(null);
});
app.use(handled);

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;
for (const path of ["sync", "next", "async", "reject", "text", "null", "next-null"]) {
  const res = await fetch(`http://127.0.0.1:${port}/${path}`);
  const type = res.headers.get("content-type")?.split(";")[0];
  const body = type === "application/json" ? await res.text() : "(html)";
  console.log(`/${path.padEnd(9)} ${res.status} ${body}`);
}
server.close();
await once(server, "close");
