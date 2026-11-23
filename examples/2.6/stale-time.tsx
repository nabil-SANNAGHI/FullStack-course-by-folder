// file: examples/2.6/stale-time.tsx
import { cleanup, sleep } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import {
  focusManager, QueryClient, QueryClientProvider, useQuery,
} from "@tanstack/react-query";
import { createFakeApi, type FakeApi } from "./fake-api.ts";

function Products({ api, staleTime }: { api: FakeApi; staleTime: number }) {
  const query = useQuery({
    queryKey: ["tenants", "acme-us", "products"],
    queryFn: ({ signal }) => api.getProducts("acme-us", signal),
    staleTime,
  });
  const names = query.data?.map((p) => p.name).join(", ") ?? "none";
  console.log(`  render: ${query.status}/${query.fetchStatus}, data: ${names}`);
  return <p>{names}</p>;
}

for (const staleTime of [0, 30_000]) {
  console.log(`staleTime: ${staleTime}`);
  const api = createFakeApi({ latencyMs: 20 });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const root = createRoot(document.createElement("div"));
  const mount = () =>
    act(() =>
      root.render(
        <QueryClientProvider client={queryClient}>
          <Products api={api} staleTime={staleTime} />
        </QueryClientProvider>,
      ),
    );
  await mount();
  await act(() => sleep(60)); // the first response (20 ms) has arrived
  await act(() => root.render(null)); // unmount the reader; the entry stays cached
  console.log(" mount again");
  await mount();
  await act(() => sleep(60));
  console.log(` window loses and regains focus (calls so far: ${api.calls})`);
  await act(() => focusManager.setFocused(false));
  await act(() => focusManager.setFocused(true));
  await act(() => sleep(60));
  console.log(` calls: ${api.calls}`);
  await act(() => root.unmount());
  queryClient.clear();
}
await cleanup();
