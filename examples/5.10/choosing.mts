// file: examples/5.10/choosing.mts
// Choosing a framework (Section 5.10.10). Part one reads what each installed package
// declares about itself. Part two runs ONE contract (the same two requests, the same
// expectations) against Express, Fastify and Hono, each with its own way of making a
// request. Express gets a real server on port 0 (never printed); Fastify uses its own
// inject; Hono takes a path and returns a web Response (no server at all). Run from
// the repository root: node examples/5.10/choosing.mts. No port, pid, path or
// duration is printed, and nothing waits on a clock.
import { readFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import express from "express";
import Fastify from "fastify";
import { Hono } from "hono";

const manifest = (name: string) =>
  JSON.parse(readFileSync(join(process.cwd(), "node_modules", name, "package.json"),
    "utf8")) as {
    version: string; dependencies?: Record<string, string>; engines?: { node?: string };
  };

console.log("== what each installed package declares");
for (const name of ["express", "fastify", "hono", "@nestjs/core", "@nestjs/common"]) {
  const m = manifest(name);
  console.log(`${name} ${m.version}: runtime dependencies ` +
    `${Object.keys(m.dependencies ?? {}).length}, engines.node ` +
    `${m.engines?.node ?? "(none declared)"}`);
}

type Reply = { status: number; body: string; type: string };
type Call = (path: string) => Promise<Reply>;

// The contract: the part of the API a client depends on. It pins the status and the
// body of the found case and only the status of the missing case.
async function contract(name: string, call: Call): Promise<void> {
  const found = await call("/items/42");
  const missing = await call("/nope");
  const ok = found.status === 200 && found.body === '{"id":"42"}' &&
    found.type.startsWith("application/json") && missing.status === 404;
  console.log(`${name}: contract ${ok ? "pass" : "FAIL"}; ` +
    `the 404 is ${missing.type.split(";")[0]}`);
}

console.log("== one contract, three frameworks");
const viaExpress = express();
viaExpress.get("/items/:id", (req, res) => { res.json({ id: req.params.id }); });
const server = viaExpress.listen(0, "127.0.0.1");
await new Promise<void>((resolve) => server.once("listening", resolve));
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
const fromWeb = async (r: Response): Promise<Reply> =>
  ({ status: r.status, body: await r.text(), type: r.headers.get("content-type") ?? "" });
await contract("express", async (path) => fromWeb(await fetch(base + path)));
await new Promise<void>((resolve) => server.close(() => resolve()));

const viaFastify = Fastify();
viaFastify.get<{ Params: { id: string } }>("/items/:id",
  async (req) => ({ id: req.params.id }));
await contract("fastify", async (path) => {
  const r = await viaFastify.inject({ method: "GET", url: path });
  const type = String(r.headers["content-type"]);
  return { status: r.statusCode, body: r.body, type };
});
await viaFastify.close();

const viaHono = new Hono();
viaHono.get("/items/:id", (c) => c.json({ id: c.req.param("id") }));
await contract("hono", async (path) => fromWeb(await viaHono.request(path)));
const sample = await viaHono.request("/items/42");
console.log(`hono's answer is a web Response: ${sample instanceof Response}`);
