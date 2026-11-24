// file: examples/2.7/timeout-in-transition.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, startTransition, Suspense, use, useState } from "react";
import { createRoot } from "react-dom/client";
import { createFakeApi } from "./fake-api.ts";
import { cached, clearCache } from "./promise-cache.ts";

const api = createFakeApi({ latencyMs: 50 });

function OrderTab({ id }: { id: string }) {
  const order = use(cached(`order ${id}`, () => api.getOrder("acme-us", id)));
  return <p>{order.id}: {order.customer}</p>;
}

function Tabs() {
  const [id, setId] = useState("A-1001");
  function open(next: string) {
    startTransition(() => {
      // Broken: the callback has returned before the timer fires, so this update is
      // not marked. Fix: call startTransition inside the timer callback.
      setTimeout(() => setId(next), 0);
    });
  }
  return (
    <>
      <button onClick={() => open("A-1002")}>next</button>
      <section>
        <Suspense fallback={<i>loading</i>}>
          <OrderTab id={id} />
        </Suspense>
      </section>
    </>
  );
}

const container = document.createElement("div");
const root = createRoot(container);
const region = () => container.querySelector("section")?.innerHTML;
await act(() => root.render(<Tabs />));
await act(() => sleep(100));
console.log(`shown:   ${region()}`);
await act(async () => {
  container.querySelector("button")?.click();
  await sleep(10); // the timer fires
});
console.log(`clicked: ${region()}`);
await act(() => sleep(100));
console.log(`loaded:  ${region()}`);

await act(() => root.unmount());
clearCache();
await cleanup();
