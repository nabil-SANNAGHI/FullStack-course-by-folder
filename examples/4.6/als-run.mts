// file: examples/4.6/als-run.mts
// The smallest AsyncLocalStorage: set a request id once, read it two calls down.
import { AsyncLocalStorage } from "node:async_hooks";

type Request = { readonly requestId: string };
const requests = new AsyncLocalStorage<Request>();
const other = new AsyncLocalStorage<string>();

function log(message: string): void {
  console.log(`[${requests.getStore()?.requestId ?? "-"}] ${message}`);
}
function saveOrder(sku: string): void {
  log(`saving ${sku}`);
}

const answer = requests.run({ requestId: "req-7" }, (sku: string) => {
  saveOrder(sku);
  other.run("unrelated", () => log(`other store holds ${other.getStore()}`));
  return 42;
}, "SKU-1");
console.log("run returned", answer);
log("after run");
try {
  requests.run({ requestId: "req-8" }, () => {
    throw new Error("boom");
  });
} catch {
  log("after a throw");
}
