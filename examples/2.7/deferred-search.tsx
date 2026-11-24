// file: examples/2.7/deferred-search.tsx
import { cleanup, sleep, type } from "./dom.ts";
import { act, Suspense, useDeferredValue, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient, QueryClientProvider, useSuspenseQuery,
} from "@tanstack/react-query";
import { createFakeApi, type FakeApi } from "./fake-api.ts";

function Results({ api, text }: { api: FakeApi; text: string }) {
  const { data } = useSuspenseQuery({
    queryKey: ["tenants", "acme-us", "orders", "search", text], // a new key suspends
    queryFn: ({ signal }) => api.searchOrders("acme-us", text, signal),
  });
  return <ul>{data.map((o) => <li key={o.id}>{o.id} {o.customer}</li>)}</ul>;
}

function OrderSearch({ api, defer }: { api: FakeApi; defer: boolean }) {
  const [text, setText] = useState("");
  const deferred = useDeferredValue(text);
  const shown = defer ? deferred : text; // what-if a: `text` without deferral
  const isStale = text !== shown; // the results lag behind the field
  return (
    <>
      <input value={text} onChange={(e) => setText(e.target.value)} />
      <section style={{ opacity: isStale ? 0.5 : 1 }}>
        {isStale && <i>Updating...</i>}
        <Suspense fallback={<i>loading</i>}>
          <Results api={api} text={shown} />
        </Suspense>
      </section>
    </>
  );
}

async function run(defer: boolean, keystrokes: string[]) {
  const api = createFakeApi({ latencyMs: 50 });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const container = document.createElement("div");
  const root = createRoot(container);
  // The section as text: its opacity, then each child, marked when React hid it.
  const region = () => {
    const section = container.querySelector("section");
    if (section === null) return "";
    const parts = [...section.children].map((el) => {
      const text = [...el.querySelectorAll("li")].map((li) => li.textContent);
      const shown = el.tagName === "UL" ? text.join(", ") : el.textContent;
      const hidden = el.getAttribute("style")?.includes("none") ?? false;
      return hidden ? `(hidden) ${shown}` : shown;
    });
    return `[opacity ${section.style.opacity}] ${parts.join(" | ")}`;
  };
  await act(() => root.render(
    <QueryClientProvider client={queryClient}>
      <OrderSearch api={api} defer={defer} />
    </QueryClientProvider>,
  ));
  await act(() => sleep(100));
  const input = container.querySelector("input");
  if (input === null) throw new Error("no input");
  for (const value of keystrokes) {
    await act(async () => {
      type(input, value);
      await sleep(10); // the next keystroke comes before the answer (50 ms)
    });
  }
  console.log(`  typed:   ${region()}`);
  await act(() => sleep(100));
  console.log(`  settled: ${region()}`);
  // Each log entry ends with the search text, for example `searchOrders acme-us "li"`.
  const texts = api.log.map((entry) => entry.split(" ").at(-1));
  console.log(`  requests: ${texts.join(", ")}`);
  await act(() => root.unmount());
  queryClient.clear();
}

console.log("useDeferredValue, typed \"lin\":");
await run(true, ["lin"]);
console.log("no deferral, typed \"lin\":");
await run(false, ["lin"]);
console.log("useDeferredValue, typed \"l\" then \"li\":");
await run(true, ["l", "li"]);
await cleanup();
