// file: examples/5.2/query-parser.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { Request, Response } from "express";

async function ask(setting: unknown, path: string): Promise<string> {
  const app = express();
  if (setting !== undefined) app.set("query parser", setting);
  app.get("/q", (req: Request, res: Response) => {
    res.json({ query: req.query, keys: Object.keys(req.query).length });
  });
  const server = app.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const { port } = server.address() as AddressInfo;
    return await (await fetch(`http://127.0.0.1:${port}${path}`)).text();
  } finally {
    server.close();
    await once(server, "close");
  }
}

const bag = "/q?a=1&a=2&b[c]=3&d[]=4&e=&f";
const settings: [string, unknown][] = [
  ["simple (default)", undefined],
  ["extended", "extended"],
  ["a function", (text: string) => ({ raw: text })],
  ["false", false],
];
for (const [label, setting] of settings) {
  console.log(label.padEnd(17), await ask(setting, bag));
}

const thirty = Array.from({ length: 30 }, (_, i) => `a[]=${i}`).join("&");
const lots = Array.from({ length: 1100 }, (_, i) => `k${i}=1`).join("&");
for (const [label, setting] of settings.slice(0, 2)) {
  const array = JSON.parse(await ask(setting, `/q?${thirty}`)).query;
  const name = Object.keys(array)[0] ?? "";
  const kind = Array.isArray(array[name]) ? "an array" : "an object";
  console.log(label.padEnd(17), `30 x a[] -> key ${name}, ${kind}`);
  const many = JSON.parse(await ask(setting, `/q?${lots}`));
  console.log(label.padEnd(17), "1100 keys sent, kept:", many.keys);
}
