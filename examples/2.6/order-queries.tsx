// file: examples/2.6/order-queries.tsx
import { cleanup, sleep } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient, QueryClientProvider, queryOptions, useQuery,
} from "@tanstack/react-query";
import { createFakeApi, type FakeApi } from "./fake-api.ts";

// Key factory: every key for a tenant starts with ["tenants", tenantId].
const orderKeys = {
  all: (tenantId: string) => ["tenants", tenantId] as const,
  list: (tenantId: string) => [...orderKeys.all(tenantId), "orders"] as const,
};

// queryOptions keeps the key and the function that reads its inputs together.
function ordersQuery(api: FakeApi, tenantId: string) {
  return queryOptions({
    queryKey: orderKeys.list(tenantId),
    queryFn: ({ signal }) => {
      signal.addEventListener("abort", () => console.log(`  aborted: ${tenantId}`));
      return api.getOrders(tenantId, signal);
    },
  });
}

const api = createFakeApi();
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

function Badge({ tenantId }: { tenantId: string }) {
  const { data } = useQuery(ordersQuery(api, tenantId));
  return <p>badge: {data?.length ?? "..."}</p>;
}

function Table({ tenantId }: { tenantId: string }) {
  const { data, isPending } = useQuery(ordersQuery(api, tenantId));
  return <p>table: {isPending ? "loading" : data?.map((o) => o.id).join(" ")}</p>;
}

const container = document.createElement("div");
const root = createRoot(container);
async function show(label: string, tenantId: string, waitMs: number) {
  console.log(label);
  await act(() =>
    root.render(
      <QueryClientProvider client={queryClient}>
        <Badge tenantId={tenantId} />
        <Table tenantId={tenantId} />
      </QueryClientProvider>,
    ),
  );
  await act(() => sleep(waitMs));
  const screen = [...container.querySelectorAll("p")].map((p) => p.textContent);
  console.log(`  ${screen.join(" | ")} (calls: ${api.calls})`);
}

api.latencyMs = 200; // acme-jp answers slowly...
await show("acme-jp, two readers", "acme-jp", 10);
api.latencyMs = 20; // ...and acme-us quickly, so acme-jp's answer would arrive last
await show("switched to acme-us", "acme-us", 300);
console.log(api.log.join(", "));

await act(() => root.unmount());
queryClient.clear();
await cleanup();
