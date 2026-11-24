// file: examples/2.6/quiz/q1-readers.tsx
import { cleanup, sleep } from "../dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { createFakeApi } from "../fake-api.ts";

const api = createFakeApi({ latencyMs: 20 });
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

function OrderCount({ tenantId }: { tenantId: string }) {
  const { data } = useQuery({
    queryKey: ["tenants", tenantId, "orders"],
    queryFn: ({ signal }) => api.getOrders(tenantId, signal),
  });
  return <p>{data?.length ?? "..."}</p>;
}

const root = createRoot(document.createElement("div"));
await act(() =>
  root.render(
    <QueryClientProvider client={queryClient}>
      <OrderCount tenantId="acme-us" />
      <OrderCount tenantId="acme-jp" />
      <OrderCount tenantId="acme-us" />
    </QueryClientProvider>,
  ),
); // no <StrictMode>
await act(() => sleep(60));
console.log(`calls: ${api.calls} (${api.log.join(", ")})`);
await act(() => root.unmount());
queryClient.clear();
await cleanup();
