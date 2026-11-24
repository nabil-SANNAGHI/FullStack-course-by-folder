// file: examples/2.7/suspend-again.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, Suspense, use, useState } from "react";
import { createRoot } from "react-dom/client";
import { createFakeApi } from "./fake-api.ts";
import { cached, clearCache } from "./promise-cache.ts";

const api = createFakeApi({ latencyMs: 50 });

function OrderLine({ id }: { id: string }) {
  const order = use(cached(`order ${id}`, () => api.getOrder("acme-us", id)));
  return <p>{order.id}: {order.customer}</p>;
}

function OrderPage() {
  const [id, setId] = useState("A-1001");
  return (
    <>
      <button onClick={() => setId("A-1002")}>next</button>
      <section>
        <Suspense fallback={<i>loading</i>}>
          <OrderLine id={id} />
        </Suspense>
      </section>
    </>
  );
}

const container = document.createElement("div");
const root = createRoot(container);
const region = () => container.querySelector("section")?.innerHTML;
await act(() => root.render(<OrderPage />));
await act(() => sleep(100));
console.log(`shown:   ${region()}`);

// A plain (urgent) update asks for an order that is not loaded yet.
await act(() => container.querySelector("button")?.click());
console.log(`clicked: ${region()}`);
await act(() => sleep(100));
console.log(`loaded:  ${region()}`);

await act(() => root.unmount());
clearCache();
await cleanup();
