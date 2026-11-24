// file: examples/2.7/clinic-boundary-inside.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, Suspense, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient, QueryClientProvider, useSuspenseQuery,
} from "@tanstack/react-query";
import { createFakeApi, type FakeApi } from "./fake-api.ts";
import { ErrorBoundary } from "./error-boundary.tsx";

type Props = { api: FakeApi };

function useOrder(api: FakeApi) {
  return useSuspenseQuery({
    queryKey: ["tenants", "acme-us", "orders", "detail", "A-1001"],
    queryFn: ({ signal }) => api.getOrder("acme-us", "A-1001", signal),
  }).data;
}

// Broken: the boundaries are in this component's output, but the read that suspends
// and throws runs in this component's render, before that output exists.
function BrokenDrawer({ api }: Props) {
  const order = useOrder(api);
  return (
    <ErrorBoundary fallback={() => <p>Details unavailable.</p>}>
      <Suspense fallback={<p>Loading details...</p>}>
        <p>{order.id}</p>
      </Suspense>
    </ErrorBoundary>
  );
}

// Fixed: the read moves into a child, so the boundaries are above it.
function DrawerBody({ api }: Props) {
  return <p>{useOrder(api).id}</p>;
}
function FixedDrawer({ api }: Props) {
  return (
    <ErrorBoundary fallback={() => <p>Details unavailable.</p>}>
      <Suspense fallback={<p>Loading details...</p>}>
        <DrawerBody api={api} />
      </Suspense>
    </ErrorBoundary>
  );
}

for (const Drawer of [BrokenDrawer, FixedDrawer] as ComponentType<Props>[]) {
  console.log(Drawer.name);
  const api = createFakeApi({ latencyMs: 50 });
  api.failNext(1); // the detail request fails
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const container = document.createElement("div");
  // The error is expected; one line instead of React's long console report.
  const root = createRoot(container, {
    onCaughtError: (error) => console.log(`  (caught: ${String(error)})`),
  });
  await act(() => root.render(
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary fallback={() => <p>The page failed.</p>}>
        <Suspense fallback={<p>Loading page...</p>}>
          <h1>Orders</h1>
          <Drawer api={api} />
        </Suspense>
      </ErrorBoundary>
    </QueryClientProvider>,
  ));
  console.log(`  start:  ${container.innerHTML}`);
  await act(() => sleep(100)); // the 50 ms request has failed
  console.log(`  100 ms: ${container.innerHTML}`);
  await act(() => root.unmount());
  queryClient.clear();
}
await cleanup();
