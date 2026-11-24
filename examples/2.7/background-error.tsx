// file: examples/2.7/background-error.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient, QueryClientProvider, useSuspenseQuery,
} from "@tanstack/react-query";
import { createFakeApi } from "./fake-api.ts";
import { ErrorBoundary } from "./error-boundary.tsx";

const api = createFakeApi({ latencyMs: 50 });
const queryKey = ["tenants", "acme-us", "orders"];

function Orders() {
  const { data, status, error } = useSuspenseQuery({
    queryKey,
    queryFn: ({ signal }) => api.getOrders("acme-us", signal),
  });
  return <p>{data.length} orders, status {status}{error ? `: ${error.message}` : ""}</p>;
}

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(
  <QueryClientProvider client={queryClient}>
    <ErrorBoundary fallback={() => <p>boundary fallback</p>}>
      <Suspense fallback={<p>loading</p>}>
        <Orders />
      </Suspense>
    </ErrorBoundary>
  </QueryClientProvider>,
));
await act(() => sleep(100));
console.log(`loaded:    ${container.innerHTML}`);

api.failNext(1); // the background refetch fails
await act(() => queryClient.invalidateQueries({ queryKey }));
await act(() => sleep(100));
console.log(`refetched: ${container.innerHTML} (calls: ${api.calls})`);

await act(() => root.unmount());
queryClient.clear();
await cleanup();
