// file: examples/5.1/paths.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { Request, Response } from "express";

const app = express();
app.set("env", "test"); // keeps the final handler from logging the stack
const show = (req: Request, res: Response) => {
  res.json(req.params);
};
const patterns = ["/orders/:ref", "/files/*", "/files/*splat", "/orders/:ref?",
  "/orders{/:ref}", "/orders/:ref(\\d+)", "/files{/*splat}"];
for (const pattern of patterns) {
  try {
    app.get(pattern, show);
    console.log("registers", pattern);
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    console.log("throws   ", pattern, "->", text.split(";")[0]);
  }
}

app.use("/dot", express().get("/orders/:ref.json", show)); // its own app

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;
try {
  const urls = ["/orders/PO-1", "/orders/PO%2F1", "/orders", "/files/a/b", "/files",
    "/dot/orders/42", "/dot/orders/42.json", "/orders/%E0%A4%A"];
  for (const url of urls) {
    const res = await fetch(`http://127.0.0.1:${port}${url}`);
    const text = await res.text();
    const body = /<pre>(.*?)(?:<br>|<\/pre>)/s.exec(text)?.[1] ?? text;
    const type = res.headers.get("content-type")?.split(";")[0];
    console.log(`GET ${url} ->`, res.status, type, body);
  }
} finally {
  server.closeAllConnections();
  server.close();
  await once(server, "close");
}
