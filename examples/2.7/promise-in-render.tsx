// file: examples/2.7/promise-in-render.tsx
import { cleanup, sleep } from "./dom.ts";
import { Suspense, use } from "react";
import { createRoot } from "react-dom/client";
import { createFakeApi } from "./fake-api.ts";
import { cached, clearCache } from "./promise-cache.ts";

// No act() here: React schedules its own retries, as in an app. (Inside act, this
// test environment stopped the broken retries after three renders.)
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false });

const api = createFakeApi({ latencyMs: 50 });
let renders = 0;

// Broken: every render calls getOrder again, so `use` receives a new promise each time.
function BrokenOrderLine({ id }: { id: string }) {
  renders += 1;
  const order = use(api.getOrder("acme-us", id));
  return <p>{order.id}: {order.customer}</p>;
}

// Fixed: the promise comes from a cache keyed by the id, created once.
function FixedOrderLine({ id }: { id: string }) {
  renders += 1;
  const order = use(cached(`order ${id}`, () => api.getOrder("acme-us", id)));
  return <p>{order.id}: {order.customer}</p>;
}

for (const OrderLine of [BrokenOrderLine, FixedOrderLine]) {
  console.log(OrderLine.name);
  renders = 0;
  api.log.length = 0;
  const container = document.createElement("div");
  const root = createRoot(container);
  root.render(
    <Suspense fallback={<p>loading</p>}>
      <OrderLine id="A-1001" />
    </Suspense>,
  );
  for (const ms of [200, 400]) {
    await sleep(200);
    console.log(`  ${ms} ms: ${container.innerHTML} (renders: ${renders}, ` +
      `calls: ${api.calls})`);
  }
  root.unmount();
}
clearCache();
await sleep(100); // let the last broken request settle before unregistering the DOM
await cleanup();
