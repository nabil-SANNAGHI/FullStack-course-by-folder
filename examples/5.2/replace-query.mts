// file: examples/5.2/replace-query.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { Request, Response } from "express";

const app = express();
app.get("/p/:ref", (req: Request, res: Response) => {
  try {
    req.query = { limit: "9" };
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    console.log("assign query ->", text);
  }
  console.log("query after assignment:", JSON.stringify(req.query));
  Object.defineProperty(req, "query", {
    value: { limit: 9 },
    configurable: true,
    enumerable: true,
  });
  console.log("query after defineProperty:", JSON.stringify(req.query));
  req.params = { ref: "REPLACED" };
  res.json({ params: req.params, query: req.query });
});

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;
try {
  const res = await fetch(`http://127.0.0.1:${port}/p/abc?limit=1`);
  console.log("response:", await res.text());
} finally {
  server.close();
  await once(server, "close");
}
