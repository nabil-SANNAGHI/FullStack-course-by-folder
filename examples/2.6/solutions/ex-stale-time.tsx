// file: examples/2.6/solutions/ex-stale-time.tsx
import { cleanup, sleep } from "../dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient, QueryClientProvider, queryOptions, useQuery,
} from "@tanstack/react-query";
import { createFakeApi, type FakeApi } from "../fake-api.ts";

// Products change rarely: 30 seconds of freshness means no request on a remount.
function productsQuery(api: FakeApi, staleTime: number) {
  return queryOptions({
    queryKey: ["tenants", "acme-us", "products"],
    queryFn: ({ signal }) => api.getProducts("acme-us", signal),
    staleTime,
  });
}

function ProductList({ api, staleTime }: { api: FakeApi; staleTime: number }) {
  const { data } = useQuery(productsQuery(api, staleTime));
  return <ul>{data?.map((p) => <li key={p.id}>{p.name}</li>)}</ul>;
}

for (const staleTime of [0, 30_000]) {
  const api = createFakeApi({ latencyMs: 20 });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const root = createRoot(document.createElement("div"));
  const show = (visible: boolean) =>
    act(() =>
      root.render(
        <QueryClientProvider client={queryClient}>
          {visible && <ProductList api={api} staleTime={staleTime} />}
        </QueryClientProvider>,
      ),
    ); // no <StrictMode>
  await show(true); // mount
  await act(() => sleep(60));
  await show(false); // unmount: the entry stays cached (gcTime)
  await show(true); // remount on the same client
  await act(() => sleep(60));
  console.log(`staleTime ${staleTime}: calls ${api.calls}`);
  await act(() => root.unmount());
  queryClient.clear();
}
await cleanup();
