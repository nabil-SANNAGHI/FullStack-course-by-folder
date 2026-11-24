// file: examples/2.7/tabs-transition.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, Suspense, use, useState, useTransition } from "react";
import { createRoot } from "react-dom/client";
import { createFakeApi } from "./fake-api.ts";
import { cached, clearCache } from "./promise-cache.ts";

const api = createFakeApi({ latencyMs: 50 });

function OrderTab({ id }: { id: string }) {
  const order = use(cached(`order ${id}`, () => api.getOrder("acme-us", id)));
  return <p>{order.id}: {order.customer}</p>;
}

function Tabs({ useTransitionForSwitch }: { useTransitionForSwitch: boolean }) {
  const [id, setId] = useState("A-1001");
  const [isPending, startTransition] = useTransition();
  function open(next: string) {
    if (useTransitionForSwitch) startTransition(() => setId(next)); // non-urgent
    else setId(next); // urgent
  }
  return (
    <>
      <button onClick={() => open("A-1002")}>next</button>
      <section>
        {isPending && <i>pending</i>}
        <Suspense fallback={<i>loading</i>}>
          <OrderTab id={id} />
        </Suspense>
      </section>
    </>
  );
}

for (const withTransition of [false, true]) {
  console.log(withTransition ? "startTransition(() => setId(...))" : "setId(...)");
  clearCache();
  const container = document.createElement("div");
  const root = createRoot(container);
  const region = () => container.querySelector("section")?.innerHTML;
  await act(() => root.render(<Tabs useTransitionForSwitch={withTransition} />));
  await act(() => sleep(100));
  console.log(`  shown:   ${region()}`);
  await act(() => container.querySelector("button")?.click());
  console.log(`  clicked: ${region()}`);
  await act(() => sleep(100));
  console.log(`  loaded:  ${region()}`);
  await act(() => root.unmount());
}
clearCache();
await cleanup();
