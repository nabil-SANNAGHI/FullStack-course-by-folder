// file: examples/2.6/dependent-query.tsx
import { cleanup, sleep } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { createFakeApi } from "./fake-api.ts";

const api = createFakeApi({ latencyMs: 100 });
const startedAt = performance.now();
const ms = () => Math.round((performance.now() - startedAt) / 50) * 50; // raw times vary

// The newest order's detail: its id comes from the list, so the detail must wait.
function NewestOrder() {
  const orders = useQuery({
    queryKey: ["tenants", "acme-us", "orders"],
    queryFn: ({ signal }) => api.getOrders("acme-us", signal),
  });
  const newestId = orders.data?.at(-1)?.id;
  const detail = useQuery({
    queryKey: ["tenants", "acme-us", "orders", newestId],
    queryFn: ({ signal }) => {
      console.log(`  ${ms()} ms: start getOrder ${newestId}`);
      return api.getOrder("acme-us", newestId!, signal); // enabled guarantees the id
    },
    enabled: newestId !== undefined, // no input yet: the query waits, idle
  });
  console.log(`  ${ms()} ms: detail ${detail.status}/${detail.fetchStatus}`);
  return <p>{detail.data?.customer}</p>;
}

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const root = createRoot(document.createElement("div"));
await act(() =>
  root.render(
    <QueryClientProvider client={queryClient}>
      <NewestOrder />
    </QueryClientProvider>,
  ),
);
await act(() => sleep(300));
console.log(`  requests: ${api.log.join(", ")}`);
await act(() => root.unmount());
queryClient.clear();
await cleanup();
