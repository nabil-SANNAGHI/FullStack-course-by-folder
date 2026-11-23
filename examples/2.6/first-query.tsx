// file: examples/2.6/first-query.tsx
import { cleanup, sleep } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { createFakeApi } from "./fake-api.ts";

const api = createFakeApi({ latencyMs: 50 });
// Created once, at module level; retries off so a failure shows at once.
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

function Products() {
  const query = useQuery({
    queryKey: ["tenants", "acme-us", "products"],
    queryFn: ({ signal }) => api.getProducts("acme-us", signal),
  });
  const names = query.data?.map((p) => p.name).join(", ") ?? "none";
  console.log(`render: ${query.status}/${query.fetchStatus}, data: ${names}`);
  return <p>{names}</p>;
}

const root = createRoot(document.createElement("div"));
await act(() =>
  root.render(
    <QueryClientProvider client={queryClient}>
      <Products />
    </QueryClientProvider>,
  ),
);
await act(() => sleep(100)); // the fake response (50 ms) has arrived
console.log(`calls: ${api.calls}`);

await act(() => root.unmount());
queryClient.clear(); // drops cached entries and their garbage-collection timers
await cleanup();
