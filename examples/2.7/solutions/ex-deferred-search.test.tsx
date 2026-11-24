// file: examples/2.7/solutions/ex-deferred-search.test.tsx
import { cleanup, sleep, type } from "../dom.ts";
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createFakeApi } from "../fake-api.ts";
import { OrderSearch } from "./ex-deferred-search.tsx";

after(cleanup);

test("old results stay under a stale marker, then new ones show", async () => {
  const api = createFakeApi({ latencyMs: 20 });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const container = document.createElement("div");
  const root = createRoot(container);
  const section = () => container.querySelector("section")?.textContent;
  await act(() =>
    root.render(
      <QueryClientProvider client={queryClient}>
        <OrderSearch api={api} />
      </QueryClientProvider>,
    ),
  );
  await act(() => sleep(40));
  assert.equal(section(), "A-1001 AdaA-1002 Linus");
  const input = container.querySelector("input");
  assert.ok(input !== null);
  await act(async () => {
    type(input, "lin");
    await sleep(5); // the answer takes 20 ms: the old results are still shown
  });
  assert.equal(section(), "Updating...A-1001 AdaA-1002 Linus");
  await act(() => sleep(40));
  assert.equal(section(), "A-1002 Linus");
  assert.deepEqual(api.log, ['searchOrders acme-us ""', 'searchOrders acme-us "lin"']);
  await act(() => root.unmount());
  queryClient.clear();
});
