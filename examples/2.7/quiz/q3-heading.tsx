// file: examples/2.7/quiz/q3-heading.tsx
import { cleanup, sleep } from "../dom.ts";
import { act, startTransition, Suspense, use, useState } from "react";
import { createRoot } from "react-dom/client";
import { createFakeApi } from "../fake-api.ts";
import { cached, clearCache } from "../promise-cache.ts";

const api = createFakeApi({ latencyMs: 50 });

function Customer({ id }: { id: string }) {
  const order = use(cached(`order ${id}`, () => api.getOrder("acme-us", id)));
  return <p>{order.customer}</p>;
}

function Page({ transition }: { transition: boolean }) {
  const [id, setId] = useState("A-1001");
  function next() {
    if (transition) startTransition(() => setId("A-1002"));
    else setId("A-1002");
  }
  return (
    <>
      <button onClick={next}>next</button>
      <h2>{id}</h2>
      <Suspense fallback={<i>loading</i>}>
        <Customer id={id} />
      </Suspense>
    </>
  );
}

for (const transition of [false, true]) {
  clearCache();
  const container = document.createElement("div");
  const root = createRoot(container);
  const screen = () => container.innerHTML.replace(/<button>next<\/button>/, "");
  await act(() => root.render(<Page transition={transition} />)); // no <StrictMode>
  await act(() => sleep(100));
  await act(() => container.querySelector("button")?.click());
  console.log(`${transition ? "transition" : "plain"}: ${screen()}`);
  await act(() => root.unmount());
}
clearCache();
await cleanup();
