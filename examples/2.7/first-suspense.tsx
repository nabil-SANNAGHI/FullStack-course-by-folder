// file: examples/2.7/first-suspense.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, Suspense, use } from "react";
import { createRoot } from "react-dom/client";
import { createFakeApi } from "./fake-api.ts";
import { cached, clearCache } from "./promise-cache.ts";

const api = createFakeApi({ latencyMs: 50 });

function OrderLine({ id }: { id: string }) {
  console.log("OrderLine: render starts");
  // Same key, same promise instance on every render (see promise-cache.ts).
  const order = use(cached(`order ${id}`, () => api.getOrder("acme-us", id)));
  console.log(`OrderLine: got ${order.id}`); // reached only once the data is there
  return <p>{order.id}: {order.customer}</p>;
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() =>
  root.render(
    <Suspense fallback={<p>loading</p>}>
      <OrderLine id="A-1001" />
    </Suspense>,
  ),
);
console.log(`screen: ${container.innerHTML}`);
await act(() => sleep(100)); // the fake response (50 ms) has arrived
console.log(`screen: ${container.innerHTML}`);
console.log(`calls: ${api.calls}`);

await act(() => root.unmount());
clearCache();
await cleanup();
