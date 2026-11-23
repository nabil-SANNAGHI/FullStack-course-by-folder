// file: examples/2.6/query-error.tsx
import { cleanup, sleep } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { createFakeApi, type FakeApi } from "./fake-api.ts";

function Products({ api }: { api: FakeApi }) {
  const { status, data, error } = useQuery({
    queryKey: ["tenants", "acme-us", "products"],
    queryFn: ({ signal }) => api.getProducts("acme-us", signal),
  });
  if (status === "pending") return <p>loading</p>;
  if (status === "error") return <p>error: {error.message}</p>;
  return <p>{data.length} products</p>;
}

async function run(label: string, queryClient: QueryClient) {
  const api = createFakeApi({ latencyMs: 20 });
  api.failNext(4); // the next four calls fail
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() =>
    root.render(
      <QueryClientProvider client={queryClient}>
        <Products api={api} />
      </QueryClientProvider>,
    ),
  );
  await act(() => sleep(300)); // enough for four 20 ms attempts
  console.log(`${label}: ${container.textContent} (calls: ${api.calls})`);
  await act(() => root.unmount());
  queryClient.clear();
}

await run("retry: false", new QueryClient({
  defaultOptions: { queries: { retry: false } },
}));
// Default retry count (3), but without the default 1 s, 2 s, 4 s waits between tries.
await run("default retry", new QueryClient({
  defaultOptions: { queries: { retryDelay: 0 } },
}));
await cleanup();
