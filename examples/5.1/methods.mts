// file: examples/5.1/methods.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { Request, Response } from "express";

const app = express();
const reply = (text: string) => (_req: Request, res: Response) => {
  res.send(text);
};
app
  .route("/orders")
  .get(reply("list"))
  .post(reply("created"))
  .all((_req: Request, res: Response) => {
    res.set("Allow", "GET, HEAD, POST").status(405).end();
  });
app.route("/only-get").get(reply("hello"));

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;
try {
  const cases = [["GET", "/orders"], ["HEAD", "/orders"], ["PUT", "/orders"],
    ["OPTIONS", "/orders"], ["HEAD", "/only-get"], ["OPTIONS", "/only-get"],
    ["POST", "/only-get"]] as const;
  for (const [method, path] of cases) {
    const res = await fetch(`http://127.0.0.1:${port}${path}`, { method });
    console.log(`${method} ${path} ->`, res.status, `allow: ${res.headers.get("allow")}`);
  }
} finally {
  server.closeAllConnections();
  server.close();
  await once(server, "close");
}
