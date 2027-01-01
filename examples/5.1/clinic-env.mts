// file: examples/5.1/clinic-env.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { Request, Response } from "express";

const app = express();
app.get("/boom", (_req: Request, _res: Response) => {
  throw new Error("secret detail");
});
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;
try {
  const res = await fetch(`http://127.0.0.1:${port}/boom`);
  const body = await res.text();
  console.log("NODE_ENV", process.env["NODE_ENV"] ?? "(unset)");
  console.log("  env setting:", app.get("env"));
  console.log("  status:", res.status);
  console.log("  body shows the message:", body.includes("secret detail"));
  console.log("  body shows a stack frame:", body.includes("    at ") || body.includes("&nbsp;at"));
} finally {
  server.closeAllConnections();
  server.close();
  await once(server, "close");
}
