// file: examples/4.10/channel-timing.mts
// Time every request of a plain http server without editing it: two subscribers.
// Usage: node examples/4.10/channel-timing.mts
import { subscribe } from "node:diagnostics_channel";
import { createServer, type IncomingMessage } from "node:http";
import { performance } from "node:perf_hooks";

const started = new WeakMap<IncomingMessage, number>();
const durations: number[] = [];
subscribe("http.server.request.start", (message) => {
  const { request } = message as { request: IncomingMessage };
  if (durations.length === 0) console.log("payload:", Object.keys(message as object));
  started.set(request, performance.now());
});
subscribe("http.server.response.finish", (message) => {
  const { request } = message as { request: IncomingMessage };
  durations.push(performance.now() - (started.get(request) ?? NaN));
});

const server = createServer((_req, res) => res.end("ok")); // the code being timed
server.listen(0, "127.0.0.1", async () => {
  const { port } = server.address() as { port: number };
  for (let i = 0; i < 4; i++) await (await fetch(`http://127.0.0.1:${port}/`)).text();
  const ok = durations.every((d) => d >= 0);
  console.log(`timed ${durations.length} requests, all >= 0: ${ok}`);
  server.close();
});
