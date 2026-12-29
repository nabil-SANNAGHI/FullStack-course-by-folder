// file: examples/5.1/context-chain.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import { bindContext, getContext, withContext } from "./context-cut.mts";

const lines: string[] = [];
const id = () => getContext()?.requestId ?? "LOST";
const app = express();
app.use((req: Request, _res: Response, next: NextFunction) => {
  const requestId = req.get("x-request-id") ?? "none";
  withContext({ requestId, tenantId: "t1" }, () => next()); // the first middleware
});
app.use(express.json());
app.post("/orders", async (_req: Request, res: Response) => {
  lines.push(`after express.json: ${id()}`);
  await new Promise((resolve) => setTimeout(resolve, 10));
  lines.push(`after await: ${id()}`);
  res.sendStatus(204);
});
app.get("/slow", async (req: Request, res: Response) => {
  const kind = req.get("x-request-id");
  res.on("close", () => lines.push(`${kind}, unbound close listener: ${id()}`));
  res.on(
    "close",
    bindContext(() => lines.push(`${kind}, bound close listener: ${id()}`)),
  );
  await new Promise((resolve) => setTimeout(resolve, 300));
  if (!res.destroyed) res.sendStatus(204);
});

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
const waitFor = async (count: number) => {
  for (let i = 0; i < 20 && lines.length < count; i++) {
    await new Promise((resolve) => setTimeout(resolve, 50)); // bounded: 1 s
  }
};
try {
  await fetch(`${base}/orders`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-request-id": "r-post" },
    body: "{}",
  });
  await fetch(`${base}/slow`, { headers: { "x-request-id": "answered" } });
  await waitFor(4);
  const controller = new AbortController();
  const request = fetch(`${base}/slow`, {
    headers: { "x-request-id": "aborted" },
    signal: controller.signal,
  }).catch(() => "aborted by the client");
  await new Promise((resolve) => setTimeout(resolve, 60));
  controller.abort();
  await request;
  await waitFor(6);
  for (const line of lines) console.log(line);
} finally {
  server.closeAllConnections();
  server.close();
  await once(server, "close");
}
