// file: examples/2.6/clinic-test-retries.tsx
import { cleanup, sleep } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { createFakeApi, type FakeApi } from "./fake-api.ts";

function Products({ api }: { api: FakeApi }) {
  const { status } = useQuery({
    queryKey: ["tenants", "acme-us", "products"],
    queryFn: ({ signal }) => api.getProducts("acme-us", signal),
  });
  return <p>{status}</p>;
}

// What a test does: render, then wait until the screen shows the error.
async function timeToError(label: string, queryClient: QueryClient) {
  const api = createFakeApi({ latencyMs: 20 });
  api.failNext(10); // the server is down
  const container = document.createElement("div");
  const root = createRoot(container);
  const start = performance.now();
  await act(() =>
    root.render(
      <QueryClientProvider client={queryClient}>
        <Products api={api} />
      </QueryClientProvider>,
    ),
  );
  let reported = false;
  while (container.textContent !== "error") {
    await act(() => sleep(50));
    const elapsed = performance.now() - start;
    if (!reported && elapsed >= 1000) {
      const shown = container.textContent;
      console.log(`${label}: after 1 s still ${shown} (calls: ${api.calls})`);
      reported = true;
    }
  }
  const seconds = Math.round((performance.now() - start) / 1000); // rounded: times vary
  console.log(`${label}: error after ${seconds} s (calls: ${api.calls})`);
  await act(() => root.unmount());
  queryClient.clear();
}

await timeToError("retry: false", new QueryClient({
  defaultOptions: { queries: { retry: false } },
}));
await timeToError("default retry", new QueryClient()); // 3 retries, waits 1 s, 2 s, 4 s
await cleanup();
