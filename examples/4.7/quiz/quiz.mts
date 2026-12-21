// file: examples/4.7/quiz/quiz.mts
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";

const CAP = 1000;
let connections = 0;

const server = http.createServer((req, res) => {
  if (req.url === "/hang") return; // never answers
  if (req.url === "/missing") {
    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "no such order" }));
    return;
  }
  if (req.url === "/orders") {
    if (Number(req.headers["content-length"] ?? 0) > CAP) {
      res.writeHead(413, { Connection: "close" }).end("too large");
    } else res.end("stored");
    return;
  }
  if (req.url === "/write") {
    const small = res.write(Buffer.alloc(100, 97));
    const big = res.write(Buffer.alloc(100_000, 98));
    console.log("write(100 bytes):", small, "| write(100000 bytes):", big);
    res.end();
    return;
  }
  res.end("ok");
});
server.on("connection", () => connections++);
server.listen(0, "127.0.0.1");
await once(server, "listening", { signal: AbortSignal.timeout(5000) });
const port = (server.address() as AddressInfo).port;
const base = `http://127.0.0.1:${port}`;
const limit = () => AbortSignal.timeout(5000);

function get(agent: http.Agent | false): Promise<void> {
  return new Promise((resolve, reject) => {
    const req = http.get({ host: "127.0.0.1", port, agent }, (res) => {
      res.resume().on("end", resolve);
    });
    req.on("error", reject);
    req.setTimeout(3000, () => req.destroy(new Error("client timeout")));
  });
}

async function four(label: string, agent: http.Agent | false) {
  connections = 0;
  for (let i = 0; i < 4; i++) await get(agent);
  console.log(`${label}: 4 requests, ${connections} connections`);
}

try {
  const missing = await fetch(`${base}/missing`, { signal: limit() });
  console.log("missing:", missing.status, missing.ok, await missing.text());

  const keep = new http.Agent({ keepAlive: true });
  await four("keepAlive agent", keep);
  keep.destroy();
  await four("agent false", false);

  const post = await fetch(`${base}/orders`, {
    method: "POST",
    body: "x".repeat(4000),
    signal: limit(),
  });
  console.log("declared 4000, cap", CAP, "->", post.status, await post.text());

  await (await fetch(`${base}/write`, { signal: limit() })).arrayBuffer();

  await fetch(`${base}/hang`, { signal: AbortSignal.timeout(100) }).catch((err) =>
    console.log("hang with timeout 100:", (err as Error).name),
  );
} finally {
  server.closeAllConnections();
  server.close();
}
