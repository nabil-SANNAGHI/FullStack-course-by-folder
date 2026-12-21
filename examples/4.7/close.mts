// file: examples/4.7/close.mts
// server.close() with one idle keep-alive connection and one active response.
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";

const server = http.createServer((req, res) => {
  if (req.url === "/hold") res.write("start"); // the body never ends
  else res.end("ok");
});
server.listen(0, "127.0.0.1");
await once(server, "listening", { signal: AbortSignal.timeout(5000) });
const port = (server.address() as AddressInfo).port;
const open = () => new Promise<number>((r) => server.getConnections((_e, n) => r(n)));
const state = async (step: string) => {
  console.log(step.padEnd(32), "listening", server.listening, "open", await open());
};

const agent = new http.Agent({ keepAlive: true });
const idle = http.get({ port, host: "127.0.0.1", agent }, (res) => res.resume());
await once(idle, "close", { signal: AbortSignal.timeout(5000) });
const held = await fetch(`http://127.0.0.1:${port}/hold`, {
  signal: AbortSignal.timeout(5000),
});
const body = held.text().catch((err: Error & { cause?: { code?: string } }) => {
  console.log("held body failed:", err.message, "cause", err.cause?.code);
});
await state("one idle, one active");

let callbackCalled = false;
server.close(() => {
  callbackCalled = true;
});
await sleep(300);
await state("after server.close()");
console.log("close callback called:", callbackCalled);

server.closeIdleConnections();
await sleep(300);
await state("after closeIdleConnections()");
console.log("close callback called:", callbackCalled);
try {
  await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(5000) });
} catch (err) {
  const cause = (err as Error & { cause?: { code?: string } }).cause;
  console.log("new request:", cause?.code);
}

server.closeAllConnections();
await body;
await sleep(100);
await state("after closeAllConnections()");
console.log("close callback called:", callbackCalled);
agent.destroy();
