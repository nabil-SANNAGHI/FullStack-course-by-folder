// file: examples/2.7/clinic-reset-key.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, Suspense, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient, QueryClientProvider, useSuspenseQuery,
} from "@tanstack/react-query";
import { createFakeApi, type FakeApi } from "./fake-api.ts";
import { ErrorBoundary } from "./error-boundary.tsx";

function Orders({ api, tenantId }: { api: FakeApi; tenantId: string }) {
  const { data } = useSuspenseQuery({
    queryKey: ["tenants", tenantId, "orders"],
    queryFn: ({ signal }) => api.getOrders(tenantId, signal),
  });
  return <p>{data.map((o) => o.id).join(" ")}</p>;
}

function Page({ api, keyed }: { api: FakeApi; keyed: boolean }) {
  const [tenantId, setTenantId] = useState("acme-us");
  return (
    <>
      <button onClick={() => setTenantId("acme-jp")}>{tenantId}</button>
      <ErrorBoundary
        key={keyed ? tenantId : undefined} // the fix: a new boundary per tenant
        fallback={() => <p>Orders unavailable.</p>}
      >
        <Suspense fallback={<p>Loading...</p>}>
          <Orders api={api} tenantId={tenantId} />
        </Suspense>
      </ErrorBoundary>
    </>
  );
}

for (const keyed of [false, true]) {
  console.log(keyed ? "boundary keyed by tenant" : "boundary without a key");
  const api = createFakeApi({ latencyMs: 50 });
  api.failNext(1); // acme-us's request fails
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const container = document.createElement("div");
  const root = createRoot(container, {
    onCaughtError: (error) => console.log(`  (caught: ${String(error)})`),
  });
  const snap = (label: string) => {
    const shown = container.querySelector("p")?.textContent;
    console.log(`  ${label}: ${shown} (calls: ${api.calls})`);
  };
  await act(() => root.render(
    <QueryClientProvider client={queryClient}>
      <Page api={api} keyed={keyed} />
    </QueryClientProvider>,
  ));
  await act(() => sleep(100));
  snap("acme-us");
  await act(() => container.querySelector("button")?.click()); // switch tenant
  await act(() => sleep(100));
  snap("acme-jp");
  await act(() => root.unmount());
  queryClient.clear();
}
await cleanup();
