// file: examples/5.1/send-types.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { Request, Response } from "express";

const app = express();
app.get("/text", (_req: Request, res: Response) => res.send("hello"));
app.get("/object", (_req: Request, res: Response) => {
  res.status(201).send({ n: 1 });
});
app.get("/json", (_req: Request, res: Response) => res.json({ n: 1 }));
app.get("/buffer", (_req: Request, res: Response) => res.send(Buffer.from("x")));
app.get("/number", (_req: Request, res: Response) => res.send(404));
app.get("/fraction", (_req: Request, res: Response) => {
  try {
    res.status(99.5);
  } catch (error) {
    const e = error as Error;
    res.send(`${e.name}: ${e.message.split(". ")[0]}`);
  }
});
app.get("/silent", (_req: Request, res: Response) => {
  res.status(404);
});

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;
try {
  for (const path of ["text", "object", "json", "buffer", "number", "fraction"]) {
    const res = await fetch(`http://127.0.0.1:${port}/${path}`);
    const type = res.headers.get("content-type") ?? "(none)";
    const etag = res.headers.has("etag") ? "etag" : "no etag";
    console.log(path.padEnd(9), res.status, type, "|", etag, "|", await res.text());
  }
  try {
    await fetch(`http://127.0.0.1:${port}/silent`, { signal: AbortSignal.timeout(300) });
  } catch (error) {
    console.log("silent    no answer in 300 ms:", (error as Error).name);
  }
} finally {
  server.closeAllConnections();
  server.close();
  await once(server, "close");
}
