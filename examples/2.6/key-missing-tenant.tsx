// file: examples/2.6/key-missing-tenant.tsx
import { cleanup, sleep } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { createFakeApi, type FakeApi } from "./fake-api.ts";

type Props = { api: FakeApi; tenantId: string };

// Broken: the query function reads tenantId, but the key does not contain it.
function BrokenOrders({ api, tenantId }: Props) {
  const { data } = useQuery({
    queryKey: ["orders"],
    queryFn: ({ signal }) => api.getOrders(tenantId, signal),
  });
  return <p>{data?.map((o) => o.id).join(" ") ?? "loading"}</p>;
}

// Fixed: every input of the query function is part of the key.
const orderKeys = {
  list: (tenantId: string) => ["tenants", tenantId, "orders"] as const,
};
function FixedOrders({ api, tenantId }: Props) {
  const { data } = useQuery({
    queryKey: orderKeys.list(tenantId),
    queryFn: ({ signal }) => api.getOrders(tenantId, signal),
  });
  return <p>{data?.map((o) => o.id).join(" ") ?? "loading"}</p>;
}

for (const Orders of [BrokenOrders, FixedOrders]) {
  const api = createFakeApi({ latencyMs: 20 });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const container = document.createElement("div");
  const root = createRoot(container);
  console.log(Orders.name);
  for (const tenantId of ["acme-us", "acme-jp"]) {
    await act(() =>
      root.render(
        <QueryClientProvider client={queryClient}>
          <Orders api={api} tenantId={tenantId} />
        </QueryClientProvider>,
      ),
    );
    await act(() => sleep(60)); // any request (20 ms) has finished
    console.log(`  ${tenantId}: ${container.textContent} (calls: ${api.calls})`);
  }
  await act(() => root.unmount());
  queryClient.clear();
}
await cleanup();
