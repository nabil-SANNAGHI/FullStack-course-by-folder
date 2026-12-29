// file: examples/5.2/no-socket.mts
// Calling the app as a function on a hand-built message. It works, but it relies on
// assignSocket and on pushing the body by hand: shown once, not used in the suite.
import { once } from "node:events";
import http from "node:http";
import { PassThrough } from "node:stream";
import express from "express";
import { createApp } from "./compose/create-app.mts";
import { memoryRepository } from "./compose/repository.mts";

async function call(app: express.Express, method: string, url: string, body?: string) {
  const req = new http.IncomingMessage(new PassThrough() as never);
  Object.assign(req, { method, url, headers: { host: "x" } });
  if (body !== undefined) {
    Object.assign(req.headers, { "content-type": "application/json" });
    req.headers["content-length"] = String(Buffer.byteLength(body));
    req.push(body);
  }
  req.push(null);
  const res = new http.ServerResponse(req);
  const sink = new PassThrough();
  const chunks: Buffer[] = [];
  sink.on("data", (chunk: Buffer) => chunks.push(chunk));
  res.assignSocket(sink as never);
  const done = once(res, "finish");
  app(req, res);
  await Promise.race([done, new Promise((resolve) => setTimeout(resolve, 1500))]);
  const raw = Buffer.concat(chunks).toString();
  const status = raw.split("\r\n")[0]?.split(" ")[1] ?? "none";
  return `${status} ${raw.split("\r\n\r\n")[1] ?? "(no answer in 1.5 s)"}`;
}

const app = createApp({ repository: memoryRepository([{ ref: "A-1", qty: 1 }]) });
console.log("GET found:", await call(app, "GET", "/orders/A-1"));
const bad = '{"ref":"","qty":1}';
console.log("POST bad body:", await call(app, "POST", "/orders", bad));
console.log("POST bad JSON:", await call(app, "POST", "/orders", "{"));
