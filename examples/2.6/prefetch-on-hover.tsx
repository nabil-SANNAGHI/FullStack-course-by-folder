// file: examples/2.6/prefetch-on-hover.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient, QueryClientProvider, queryOptions, useQuery, useQueryClient,
} from "@tanstack/react-query";
import { createFakeApi, type FakeApi } from "./fake-api.ts";

type Setup = { api: FakeApi; prefetch: boolean; staleTime: number };

// One definition for the prefetch and the reader: same key, same function, same
// staleTime.
function orderDetailQuery({ api, staleTime }: Setup, tenantId: string, id: string) {
  return queryOptions({
    queryKey: ["tenants", tenantId, "orders", id],
    queryFn: ({ signal }) => api.getOrder(tenantId, id, signal),
    staleTime,
  });
}

function OrderDetail({ setup, id }: { setup: Setup; id: string }) {
  const { data, status, fetchStatus } = useQuery(orderDetailQuery(setup, "acme-us", id));
  console.log(`  detail render: ${status}/${fetchStatus}, ${data?.customer ?? "none"}`);
  return <p>{data?.customer}</p>;
}

function OrderRow({ setup, id, onOpen }: {
  setup: Setup; id: string; onOpen: (id: string) => void;
}) {
  const queryClient = useQueryClient();
  // Intent: the pointer is on the row or the keyboard focused it. Errors are ignored
  // here; if the prefetch failed, the detail's own useQuery fetches and reports.
  const prefetch = () => {
    if (!setup.prefetch) return;
    queryClient.query(orderDetailQuery(setup, "acme-us", id)).catch(() => {});
  };
  return (
    <button onMouseEnter={prefetch} onFocus={prefetch} onClick={() => onOpen(id)}>
      {id}
    </button>
  );
}

function OrdersPage({ setup }: { setup: Setup }) {
  const [openId, setOpenId] = useState<string | null>(null);
  if (openId !== null) return <OrderDetail setup={setup} id={openId} />;
  return <OrderRow setup={setup} id="A-1002" onOpen={setOpenId} />;
}

const setups: Array<Omit<Setup, "api">> = [
  { prefetch: false, staleTime: 30_000 },
  { prefetch: true, staleTime: 0 },
  { prefetch: true, staleTime: 30_000 },
];
for (const { prefetch, staleTime } of setups) {
  console.log(`prefetch on hover: ${prefetch}, staleTime: ${staleTime}`);
  const setup: Setup = { api: createFakeApi({ latencyMs: 100 }), prefetch, staleTime };
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() =>
    root.render(
      <QueryClientProvider client={queryClient}>
        <OrdersPage setup={setup} />
      </QueryClientProvider>,
    ),
  );
  const row = container.querySelector("button")!;
  // React's onMouseEnter listens to "mouseover" events.
  await act(() => row.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })));
  await act(() => sleep(150)); // the user moves to the row and clicks
  await act(() => row.click());
  await act(() => sleep(200));
  console.log(`  requests: ${setup.api.log.join(", ")}`);
  await act(() => root.unmount());
  queryClient.clear();
}
await cleanup();
