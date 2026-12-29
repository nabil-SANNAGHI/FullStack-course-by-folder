// file: examples/5.1/body.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { Request, Response } from "express";

const app = express();
app.set("env", "test"); // keeps the final handler from logging the stack
const show = (req: Request, res: Response) => {
  const body: unknown = req.body; // read it as unknown, then check it
  const text = Buffer.isBuffer(body) ? `Buffer of ${body.length}` : JSON.stringify(body);
  res.type("text").send(text ?? "undefined");
};
app.post("/none", show);
app.post("/json", express.json(), show);
app.post("/lax", express.json({ strict: false }), show);
app.post("/form", express.urlencoded(), show);
app.post("/text", express.text(), show);
app.post("/raw", express.raw(), show);
// req.is: the matching type from the list, or false
app.post("/is", (req: Request, res: Response) => {
  res.type("text").send(String(req.is(["json", "+json"])));
});

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;
const json = "application/json";
const cases: [string, string, string, string?][] = [
  ["/none", "no parser", '{"a":1}', json],
  ["/json", "json", '{"a":1}', json],
  ["/json", "json, text/plain", '{"a":1}', "text/plain"],
  ["/json", "json, empty body", "", json],
  ["/json", "json, top-level string", '"hi"', json],
  ["/lax", "strict: false", '"hi"', json],
  ["/form", "urlencoded", "a=1&b[c]=2&a=3", "application/x-www-form-urlencoded"],
  ["/text", "text", "plain", "text/plain"],
  ["/raw", "raw", "abc", "application/octet-stream"],
  ["/is", "req.is, json", '{"a":1}', json],
  ["/is", "req.is, vnd+json", '{"a":1}', "application/vnd.api+json"],
  ["/is", "req.is, text/plain", "plain", "text/plain"],
];
try {
  for (const [path, label, body, type] of cases) {
    const headers: Record<string, string> = type ? { "content-type": type } : {};
    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      method: "POST",
      body,
      headers,
    });
    const text = await res.text();
    const page = /<pre>(.*?)(?:<br>|<\/pre>)/s.exec(text)?.[1]; // the final handler
    console.log(label.padEnd(24), res.status, page?.split(":")[0] ?? text);
  }
} finally {
  server.closeAllConnections();
  server.close();
  await once(server, "close");
}
