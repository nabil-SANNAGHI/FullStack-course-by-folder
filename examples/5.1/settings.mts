// file: examples/5.1/settings.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { Request, Response } from "express";

const app = express();
for (const name of ["x-powered-by", "etag", "query parser", "trust proxy", "env"]) {
  console.log(name.padEnd(13), JSON.stringify(app.get(name)));
}
app.get("/probe", (req: Request, res: Response) => {
  res.json({ query: req.query, ip: req.ip });
});

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;
const url = `http://127.0.0.1:${port}/probe?a=1&a=2&b[c]=3`;

async function show(label: string): Promise<void> {
  const res = await fetch(url, { headers: { "X-Forwarded-For": "9.9.9.9" } });
  const body = await res.text();
  const header = (name: string) => res.headers.get(name) ?? "(none)";
  console.log(`${label}: x-powered-by ${header("x-powered-by")}, etag ${
    res.headers.has("etag") ? "yes" : "no"}`);
  console.log(`  ${body}`);
}

try {
  await show("defaults");
  app.disable("x-powered-by");
  app.set("etag", false);
  app.set("query parser", "extended");
  app.set("trust proxy", true);
  console.log("enabled x-powered-by:", app.enabled("x-powered-by"));
  await show("changed ");
} finally {
  server.closeAllConnections();
  server.close();
  await once(server, "close");
}
