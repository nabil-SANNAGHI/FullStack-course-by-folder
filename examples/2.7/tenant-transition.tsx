// file: examples/2.7/tenant-transition.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, Suspense, useState, useTransition } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient, QueryClientProvider, useSuspenseQuery,
} from "@tanstack/react-query";
import { createFakeApi, type FakeApi } from "./fake-api.ts";

type Props = { api: FakeApi; tenantId: string; text: string };

function Orders({ api, tenantId, text }: Props) {
  const { data } = useSuspenseQuery({
    queryKey: ["tenants", tenantId, "orders", "search", text], // a new key suspends
    queryFn: ({ signal }) => api.searchOrders(tenantId, text, signal),
  });
  return <ul>{data.map((o) => <li key={o.id}>{o.id} {o.customer}</li>)}</ul>;
}

function OrderSearch({ api }: { api: FakeApi }) {
  const [tenantId, setTenantId] = useState("acme-us");
  const [text, setText] = useState("");
  const [isPending, startTransition] = useTransition();
  return (
    <>
      <button onClick={() => startTransition(() => setText("linus"))}>filter</button>
      <button onClick={() => startTransition(() => {
        setTenantId("acme-jp");
        setText("");
      })}>tenant</button>
      <section>
        {isPending && <i>pending</i>}
        {/* Same tenant: the transition keeps the old list. New tenant: a new key makes
            a new boundary, which shows its fallback even inside a transition. */}
        <Suspense key={tenantId} fallback={<i>loading</i>}>
          <Orders api={api} tenantId={tenantId} text={text} />
        </Suspense>
      </section>
    </>
  );
}

const api = createFakeApi({ latencyMs: 50 });
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const container = document.createElement("div");
const root = createRoot(container);
const region = () => container.querySelector("section")?.innerHTML;
const click = (name: string) =>
  [...container.querySelectorAll("button")].find((b) => b.textContent === name)?.click();

await act(() => root.render(
  <QueryClientProvider client={queryClient}>
    <OrderSearch api={api} />
  </QueryClientProvider>,
));
await act(() => sleep(100));
console.log(`shown:          ${region()}`);
for (const name of ["filter", "tenant"]) {
  await act(() => click(name));
  console.log(`${name} clicked: ${region()}`);
  await act(() => sleep(100));
  console.log(`${name} loaded:  ${region()}`);
}
console.log(`requests: ${api.log.join(", ")}`);

await act(() => root.unmount());
queryClient.clear();
await cleanup();
