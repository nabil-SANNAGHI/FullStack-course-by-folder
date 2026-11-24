// file: examples/2.7/use-in-try-catch.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, Suspense, use } from "react";
import { createRoot } from "react-dom/client";
import { createFakeApi } from "./fake-api.ts";
import { cached, clearCache } from "./promise-cache.ts";

const api = createFakeApi({ latencyMs: 50 });

// Broken: the try/catch also catches the signal `use` throws to suspend.
function OrderLine({ id }: { id: string }) {
  try {
    const order = use(cached(`order ${id}`, () => api.getOrder("acme-us", id)));
    return <p>{order.id}: {order.customer}</p>;
  } catch (error) {
    console.log(`caught: ${String(error)}`);
    return <p>could not load {id}</p>;
  }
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
await act(() => sleep(100)); // the data has arrived
console.log(`screen: ${container.innerHTML}`);

await act(() => root.unmount());
clearCache();
await cleanup();
