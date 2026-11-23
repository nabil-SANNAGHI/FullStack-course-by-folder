// file: examples/2.6/gc-time.tsx
import { cleanup, sleep } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { createFakeApi, type FakeApi } from "./fake-api.ts";

const key = ["tenants", "acme-us", "products"];

function Products({ api, gcTime }: { api: FakeApi; gcTime: number }) {
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => api.getProducts("acme-us", signal),
    gcTime,
  });
  const names = query.data?.map((p) => p.name).join(", ") ?? "none";
  console.log(`  render: ${query.status}/${query.fetchStatus}, data: ${names}`);
  return <p>{names}</p>;
}

for (const gcTime of [5 * 60_000, 100]) {
  console.log(`gcTime: ${gcTime}`);
  const api = createFakeApi({ latencyMs: 20 });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const root = createRoot(document.createElement("div"));
  const mount = () =>
    act(() =>
      root.render(
        <QueryClientProvider client={queryClient}>
          <Products api={api} gcTime={gcTime} />
        </QueryClientProvider>,
      ),
    );
  await mount();
  await act(() => sleep(60));
  await act(() => root.render(null)); // no reader left: the entry is inactive
  await act(() => sleep(200)); // longer than 100 ms, far shorter than 5 minutes
  const cached = queryClient.getQueryData(key) !== undefined;
  console.log(` after 200 ms inactive, still cached: ${cached}; mount again`);
  await mount();
  await act(() => sleep(60));
  console.log(` calls: ${api.calls}`);
  await act(() => root.unmount());
  queryClient.clear();
}
await cleanup();
