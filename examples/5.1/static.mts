// file: examples/5.1/static.mts
import { once } from "node:events";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import express from "express";

const dir = await mkdtemp(join(tmpdir(), "static-"));
await mkdir(join(dir, "public"));
await writeFile(join(dir, "public", "hello.txt"), "hello\n");
await writeFile(join(dir, "secret.txt"), "outside the root\n");
const app = express().use(express.static(join(dir, "public")));
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;

// node:http, because fetch revalidates by itself and hides the 304
function get(path: string, headers: http.OutgoingHttpHeaders = {}) {
  return new Promise<http.IncomingMessage>((resolve, reject) => {
    http.get({ port, host: "127.0.0.1", path, headers }, resolve).on("error", reject);
  });
}
try {
  const first = await get("/hello.txt");
  first.resume();
  const etag = String(first.headers.etag);
  console.log("GET /hello.txt ->", first.statusCode, etag.startsWith('W/"'));
  const second = await get("/hello.txt", { "if-none-match": etag });
  second.resume();
  console.log("again with If-None-Match ->", second.statusCode);
  const climb = await get("/..%2fsecret.txt");
  climb.resume();
  console.log("GET /..%2fsecret.txt ->", climb.statusCode);
} finally {
  server.closeAllConnections();
  server.close();
  await once(server, "close");
  await rm(dir, { recursive: true, force: true });
}
