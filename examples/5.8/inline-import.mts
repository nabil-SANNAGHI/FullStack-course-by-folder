// file: examples/5.8/inline-import.mts
// The import runs inside the request. `pause` stands for the time one order takes and
// `go` ends it, so the run needs no clock. The client gives up, then the supplier
// retries.
import { createServer } from "node:http";
import { setImmediate as tick } from "node:timers/promises";
import { makeOrder } from "./order-cut.mts";

const refs = ["PO-1", "PO-2", "PO-3"];
const saved: string[] = [];
const waiting: (() => void)[] = [];
const pause = (): Promise<void> => new Promise((resolve) => waiting.push(resolve));
const go = async (): Promise<void> => {
  while (waiting.length === 0) await tick();
  waiting.shift()?.();
  await tick();
};

const server = createServer(async (req, res) => {
  req.resume();
  for (const ref of refs) {
    await pause();
    saved.push(makeOrder(ref).ref);
  }
  res.end(`imported ${saved.length}`);
});
await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
const address = server.address();
if (address === null || typeof address === "string") throw new Error("no port");
const url = `http://127.0.0.1:${address.port}/imports`;
const post = (signal: AbortSignal): Promise<Response> =>
  fetch(url, { method: "POST", signal });

try {
  const abort = new AbortController();
  const first = post(abort.signal).catch((e: Error) => e.name);
  await go();
  console.log("request 1: the client waits, saved so far:", saved.join(","));
  abort.abort();
  console.log("request 1: the client gave up:", await first);
  await go();
  await go();
  console.log("request 1: the work went on, saved:", saved.join(","));

  const retry = post(AbortSignal.timeout(10_000));
  for (let i = 0; i < refs.length; i++) await go();
  const answer = await retry;
  console.log("request 2: the supplier's retry:", answer.status, await answer.text());
  console.log("saved in all:", saved.join(","));
} finally {
  server.close();
  server.closeAllConnections();
}
