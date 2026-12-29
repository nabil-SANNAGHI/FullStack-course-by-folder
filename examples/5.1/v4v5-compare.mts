// file: examples/5.1/v4v5-compare.mts
// The same checks against whichever Express is installed next to this file.
import { once } from "node:events";
import { createRequire } from "node:module";
import type { AddressInfo } from "node:net";
import express from "express";
import type { Request, Response } from "express";

const info = createRequire(import.meta.url)("express/package.json") as {
  version: string;
  engines: { node: string };
};
const warnings: string[] = [];
process.stderr.write = ((chunk: unknown) => {
  const found = /deprecated (.+?)(?:: | at |\n|$)/.exec(String(chunk));
  if (found?.[1]) warnings.push(found[1]);
  return true;
}) as typeof process.stderr.write;

const show = (label: string, value: string) => console.log(`${label.padEnd(26)}${value}`);
const attempt = (label: string, fn: () => unknown) => {
  try {
    show(label, String(fn()));
  } catch (error) {
    show(label, `THROWS ${(error as Error).message.split(/[;\n]/)[0]}`);
  }
};
const app = express();
const loose = app as unknown as Record<string, unknown>;
show("express", `${info.version} (node ${info.engines.node})`);
attempt("get('/files/*')", () => app.get("/files/*", () => undefined) && "registered");
attempt("get('/orders/:ref?')", () => app.get("/orders/:ref?", () => undefined) && "ok");
attempt("typeof app.del", () => typeof loose["del"]);
attempt("typeof app.router", () => typeof loose["router"]);
attempt("query parser default", () => app.get("query parser"));

app.post("/json", express.json(), (req: Request, res: Response) => {
  res.json({ body: req.body ?? "undefined" });
});
app.post("/form", express.urlencoded(), (req: Request, res: Response) => {
  res.json({ body: req.body ?? "undefined" });
});
app.get("/old-send", (_req: Request, res: Response) => {
  (res as unknown as { send: (...args: unknown[]) => void }).send(201, "x");
});
app.get("/old-json", (_req: Request, res: Response) => {
  (res as unknown as { json: (...args: unknown[]) => void }).json({ a: 1 }, 201);
});
app.get("/status-text", (_req: Request, res: Response) => {
  try {
    res.status("201" as unknown as number);
    res.end("accepted");
  } catch (error) {
    res.end(`THROWS ${(error as Error).name}`);
  }
});

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
const ask = async (label: string, path: string, init?: RequestInit) => {
  const res = await fetch(base + path, init);
  show(label, `${res.status} ${(await res.text()).slice(0, 40)}`);
};
const form = { "content-type": "application/x-www-form-urlencoded" };
try {
  await ask("json, text/plain", "/json", { method: "POST", body: "{}",
    headers: { "content-type": "text/plain" } });
  await ask("urlencoded a[b]=1", "/form",
    { method: "POST", body: "a[b]=1", headers: form });
  await ask("res.send(201, 'x')", "/old-send");
  await ask("res.json(obj, 201)", "/old-json");
  await ask("res.status('201')", "/status-text");
} finally {
  server.closeAllConnections();
  server.close();
  await once(server, "close");
}
for (const warning of [...new Set(warnings)]) show("deprecation", warning);
