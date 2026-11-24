// file: examples/2.6/solutions/ex-retry-button.test.tsx
import { cleanup, sleep } from "../dom.ts";
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createFakeApi } from "../fake-api.ts";
import { ProductList } from "./ex-retry-button.tsx";

after(cleanup);

test("shows the error, and Retry loads the products", async () => {
  const api = createFakeApi({ latencyMs: 10, failures: 1 }); // the first call fails
  // A new client per test, and no retries: the error shows after one call.
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() =>
    root.render(
      <QueryClientProvider client={queryClient}>
        <ProductList api={api} />
      </QueryClientProvider>,
    ),
  );
  await act(() => sleep(30));
  assert.match(container.textContent ?? "", /Could not load products/);
  await act(() => container.querySelector("button")!.click());
  await act(() => sleep(30));
  assert.equal(container.textContent, "2 products");
  assert.equal(api.calls, 2);
  await act(() => root.unmount());
  queryClient.clear();
});
