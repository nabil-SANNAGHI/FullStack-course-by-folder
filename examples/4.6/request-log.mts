// file: examples/4.6/request-log.mts
// Two simulated requests share three layers; each log line names its own request.
// Run it with one mode: context or none.
import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";

const requests = new AsyncLocalStorage<{ readonly requestId: string }>();
const useContext = (process.argv[2] ?? "context") === "context";

function log(message: string): void {
  console.log(`[${requests.getStore()?.requestId ?? "-"}] ${message}`);
}
async function loadOrder(n: number): Promise<void> {
  await sleep(n);
  log("order loaded");
}
async function reserveStock(n: number): Promise<void> {
  await sleep(n);
  log("stock reserved");
}
async function handle(name: string, n: number): Promise<void> {
  log(`${name} started`);
  await loadOrder(n);
  await reserveStock(n + 1);
  log(`${name} finished`);
}
const serve = (name: string, n: number): Promise<void> =>
  useContext
    ? requests.run({ requestId: `${name}-${randomUUID().slice(0, 4)}` }, handle, name, n)
    : handle(name, n);
await Promise.all([serve("A", 2), serve("B", 3)]);
