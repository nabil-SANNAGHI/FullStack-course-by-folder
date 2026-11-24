// file: examples/2.7/suspense-query.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient, QueryClientProvider, QueryErrorResetBoundary, useSuspenseQuery,
} from "@tanstack/react-query";
import { createFakeApi, type FakeApi } from "./fake-api.ts";
import { ErrorBoundary } from "./error-boundary.tsx";

function Orders({ api }: { api: FakeApi }) {
  const { data } = useSuspenseQuery({ // data is always defined here
    queryKey: ["tenants", "acme-us", "orders"],
    queryFn: ({ signal }) => api.getOrders("acme-us", signal),
  });
  return <ul>{data.map((o) => <li key={o.id}>{o.id}</li>)}</ul>;
}

function OrdersRegion({ api, connectReset }: { api: FakeApi; connectReset: boolean }) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <ErrorBoundary
          onReset={connectReset ? reset : undefined}
          fallback={(_error, tryAgain) => (
            <p>Something went wrong. <button onClick={tryAgain}>Try again</button></p>
          )}
        >
          <Suspense fallback={<p>loading</p>}>
            <Orders api={api} />
          </Suspense>
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  );
}

async function run(connectReset: boolean) {
  console.log(`onReset connected to QueryErrorResetBoundary: ${connectReset}`);
  const api = createFakeApi({ latencyMs: 50 });
  api.failNext(1); // the first request fails
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const container = document.createElement("div");
  // The boundary's error is expected; replace React's long console report with a line.
  const root = createRoot(container, {
    onCaughtError: (error) => console.log(`  (caught: ${String(error)})`),
  });
  const snap = (label: string) =>
    console.log(`  ${label}: ${container.textContent} (calls: ${api.calls})`);

  await act(() => root.render(
    <QueryClientProvider client={queryClient}>
      <OrdersRegion api={api} connectReset={connectReset} />
    </QueryClientProvider>,
  ));
  snap("start");
  await act(() => sleep(100));
  snap("100 ms");
  await act(() => container.querySelector("button")?.click());
  snap("clicked");
  await act(() => sleep(100));
  snap("100 ms later");

  await act(() => root.unmount());
  queryClient.clear();
}

await run(true);
await run(false);
await cleanup();
