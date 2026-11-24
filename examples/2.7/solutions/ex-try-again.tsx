// file: examples/2.7/solutions/ex-try-again.tsx
import { cleanup, sleep } from "../dom.ts";
import { act, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient, QueryClientProvider, QueryErrorResetBoundary, useSuspenseQuery,
} from "@tanstack/react-query";
import { createFakeApi, type FakeApi } from "../fake-api.ts";
import { ErrorBoundary } from "../error-boundary.tsx";

function ProductCount({ api }: { api: FakeApi }) {
  const { data } = useSuspenseQuery({
    queryKey: ["tenants", "acme-us", "products"],
    queryFn: ({ signal }) => api.getProducts("acme-us", signal),
  });
  return <p>{data.length} products</p>;
}

function ProductRegion({ api }: { api: FakeApi }) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        // onReset={reset} clears the query's error, so Try again fetches again.
        <ErrorBoundary
          onReset={reset}
          fallback={(error, tryAgain) => (
            <p>{error.message} <button onClick={tryAgain}>Try again</button></p>
          )}
        >
          <Suspense fallback={<p>loading</p>}>
            <ProductCount api={api} />
          </Suspense>
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  );
}

const api = createFakeApi({ latencyMs: 50, failures: 1 }); // the first call fails
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const container = document.createElement("div");
// The error is expected: replace React's long console report with one line.
const root = createRoot(container, {
  onCaughtError: (error) => console.log(`(caught: ${String(error)})`),
});
const snap = (label: string) =>
  console.log(`${label}: ${container.textContent} (calls: ${api.calls})`);

await act(() =>
  root.render(
    <QueryClientProvider client={queryClient}>
      <ProductRegion api={api} />
    </QueryClientProvider>,
  ),
); // no <StrictMode>
await act(() => sleep(100));
snap("before");
await act(() => container.querySelector("button")?.click());
snap("clicked");
await act(() => sleep(100));
snap("after");
await act(() => root.unmount());
queryClient.clear();
await cleanup();
