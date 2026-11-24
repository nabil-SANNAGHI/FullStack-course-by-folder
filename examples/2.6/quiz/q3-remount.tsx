// file: examples/2.6/quiz/q3-remount.tsx
import { cleanup, sleep } from "../dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { createFakeApi, type FakeApi } from "../fake-api.ts";

function Products({ api, staleTime }: { api: FakeApi; staleTime: number }) {
  const { data } = useQuery({
    queryKey: ["tenants", "acme-us", "products"],
    queryFn: ({ signal }) => api.getProducts("acme-us", signal),
    staleTime,
  });
  return <p>{data?.length ?? "..."}</p>;
}

for (const staleTime of [0, 10_000]) {
  const api = createFakeApi({ latencyMs: 20 });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const root = createRoot(document.createElement("div"));
  const show = (visible: boolean) =>
    act(() =>
      root.render(
        <QueryClientProvider client={queryClient}>
          {visible && <Products api={api} staleTime={staleTime} />}
        </QueryClientProvider>,
      ),
    ); // no <StrictMode>
  await show(true);
  await act(() => sleep(60));
  await show(false); // unmount the reader
  await show(true); // mount it again on the same client
  await act(() => sleep(60));
  console.log(`staleTime ${staleTime}: calls ${api.calls}`);
  await act(() => root.unmount());
  queryClient.clear();
}
await cleanup();
