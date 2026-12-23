// file: examples/4.11/drain-http.mts
// Three servers, each with one request in flight on a kept-alive connection: plain
// close(), drain() with a response that ends, drain() with one that never ends.
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";

function drain(server: http.Server, graceMs: number): Promise<"clean" | "forced"> {
  return new Promise((resolve) => {
    let forced = false;
    const reap = setInterval(() => server.closeIdleConnections(), 25);
    const deadline = setTimeout(() => {
      forced = true;
      server.closeAllConnections();
    }, graceMs);
    server.close(() => {
      clearInterval(reap);
      clearTimeout(deadline);
      resolve(forced ? "forced" : "clean");
    });
  });
}

async function scenario(name: string, endsMs: number, stop: "close" | "drain") {
  const server = http.createServer((_req, res) => {
    res.write("start");
    if (endsMs > 0) setTimeout(() => res.end(" end"), endsMs);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  const agent = new http.Agent({ keepAlive: true });
  const seen = new Promise<string>((resolve) => {
    http.get({ host: "127.0.0.1", port, agent }, (res) => {
      res.resume();
      res.on("end", () => resolve("complete"));
      res.on("error", (err: NodeJS.ErrnoException) => resolve(`error ${err.code}`));
    }).on("error", (err: NodeJS.ErrnoException) => resolve(`error ${err.code}`));
  });
  await sleep(100);
  const started = performance.now();
  let result: string;
  if (stop === "drain") result = await drain(server, 600);
  else {
    let called = false;
    server.close(() => (called = true));
    await sleep(1000);
    result = `callback called after 1000 ms: ${called}`;
  }
  console.error(`${name} took ${Math.round(performance.now() - started)} ms`);
  await sleep(50);
  console.log(`${name}: ${result}; client saw ${await Promise.race([seen, "pending"])}`);
  agent.destroy();
  server.closeAllConnections();
}

await scenario("close() alone", 200, "close");
await scenario("drain(), ends", 200, "drain");
await scenario("drain(), never ends", 0, "drain");
