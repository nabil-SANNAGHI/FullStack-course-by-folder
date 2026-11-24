// file: examples/2.7/solutions/ex-orders-dashboard.tsx
import { cleanup, sleep } from "../dom.ts";
import { act, Suspense, useState, useTransition } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient, QueryClientProvider, useSuspenseQueries,
} from "@tanstack/react-query";
import { createFakeApi, type FakeApi } from "../fake-api.ts";

type Props = { api: FakeApi; tenantId: string; text: string };

function Dashboard({ api, tenantId, text }: Props) {
  // One hook, two queries: both requests start together, so there is no waterfall.
  const [orders, products] = useSuspenseQueries({
    queries: [
      {
        queryKey: ["tenants", tenantId, "orders", "search", text],
        queryFn: ({ signal }) => api.searchOrders(tenantId, text, signal),
      },
      {
        queryKey: ["tenants", tenantId, "products"],
        queryFn: ({ signal }) => api.getProducts(tenantId, signal),
      },
    ],
  });
  const ids = orders.data.map((o) => o.id).join(" ");
  return <p>{ids} / {products.data.length} products</p>;
}

function Page({ api }: { api: FakeApi }) {
  const [tenantId, setTenantId] = useState("acme-us");
  const [text, setText] = useState("");
  const [isPending, startTransition] = useTransition();
  function switchTenant() {
    setTenantId("acme-jp"); // urgent: the new key below shows the fallback
    setText("");
  }
  return (
    <>
      <button onClick={() => startTransition(() => setText("linus"))}>filter</button>
      <button onClick={switchTenant}>tenant</button>
      <section>
        {isPending && <i>pending </i>}
        {/* Keyed by tenant: never a frame of the previous tenant's data. */}
        <Suspense key={tenantId} fallback={<i>loading</i>}>
          <Dashboard api={api} tenantId={tenantId} text={text} />
        </Suspense>
      </section>
    </>
  );
}

const api = createFakeApi({ latencyMs: 50 });
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const container = document.createElement("div");
const root = createRoot(container);
const region = () => container.querySelector("section")?.textContent;
const click = (name: string) =>
  [...container.querySelectorAll("button")].find((b) => b.textContent === name)?.click();

await act(() =>
  root.render(
    <QueryClientProvider client={queryClient}>
      <Page api={api} />
    </QueryClientProvider>,
  ),
); // no <StrictMode>
await act(() => sleep(100));
console.log(`shown:          ${region()}`);
for (const name of ["filter", "tenant"]) {
  await act(() => click(name));
  console.log(`${name} clicked: ${region()}`);
  await act(() => sleep(100));
  console.log(`${name} loaded:  ${region()}`);
}
console.log("requests:");
for (const entry of api.log) console.log(`  ${entry}`);
await act(() => root.unmount());
queryClient.clear();
await cleanup();
