// file: examples/4.7/body-caps.mts
// Three ways to cap a request body at 1,024 bytes, and what each one leaves open.
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";

const CAP = 1024;

async function readCapped(req: http.IncomingMessage, destroyOnReturn: boolean) {
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn })) {
    size += (chunk as Buffer).length;
    if (size > CAP) throw new RangeError(`cap hit at ${size}`);
  }
  return size;
}

const server = http.createServer(async (req, res) => {
  const route = req.url ?? "/";
  const declared = Number(req.headers["content-length"] ?? 0);
  if (route === "/declared" && declared > CAP) {
    res.writeHead(413, { Connection: "close" }).end("declared too large"); // no read
    return;
  }
  try {
    const size = await readCapped(req, route !== "/kept");
    res.end(`ok ${size}`);
  } catch (err) {
    console.log(route, (err as Error).message);
    console.log(route, "destroyed", req.destroyed, "socket null", req.socket === null);
    res.writeHead(413, { Connection: "close" }).end("too large");
  }
});

server.listen(0, "127.0.0.1");
await once(server, "listening", { signal: AbortSignal.timeout(5000) });
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

type Body = string | ReadableStream<Uint8Array>;

async function post(route: string, body: Body, label: string) {
  const reply = await fetch(base + route, {
    method: "POST",
    body,
    duplex: "half",
    signal: AbortSignal.timeout(5000),
  } as RequestInit);
  const text = await reply.text();
  console.log(label, "->", reply.status, text, reply.headers.get("connection"));
}

function tenChunks(): ReadableStream<Uint8Array> {
  let n = 0;
  return new ReadableStream({
    pull(controller) {
      if (n++ < 10) controller.enqueue(new Uint8Array(500));
      else controller.close();
    },
  });
}

try {
  await post("/declared", "x".repeat(4000), "declared 4000");
  await post("/counted", "x".repeat(500), "counted 500");
  await post("/counted", "x".repeat(4000), "counted 4000");
  await post("/counted", tenChunks(), "chunked 10x500");
  await post("/kept", "x".repeat(4000), "kept 4000");
} finally {
  server.closeAllConnections();
  server.close();
}
