// file: examples/2.6/double-submit.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, useRef } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider, useMutation } from "@tanstack/react-query";
import { createFakeApi, type FakeApi, type OrderInput } from "./fake-api.ts";

const grace: OrderInput = { customer: "Grace", productId: "mug", quantity: 1 };

function PlaceOrder({ api, refGuard }: { api: FakeApi; refGuard: boolean }) {
  const sending = useRef(false); // set synchronously, unlike isPending
  const placeOrder = useMutation({
    mutationFn: (input: OrderInput) => api.placeOrder("acme-us", input),
    onSettled: () => {
      sending.current = false; // the next order may start
    },
  });
  function submit() {
    if (refGuard) {
      if (sending.current) return; // a second click before the re-render stops here
      sending.current = true;
    }
    placeOrder.mutate(grace);
  }
  return (
    <button disabled={placeOrder.isPending} onClick={submit}>
      Place order
    </button>
  );
}

for (const refGuard of [false, true]) {
  console.log(`disabled={isPending}, ref guard: ${refGuard}`);
  const api = createFakeApi({ latencyMs: 20 });
  const queryClient = new QueryClient();
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() =>
    root.render(
      <QueryClientProvider client={queryClient}>
        <PlaceOrder api={api} refGuard={refGuard} />
      </QueryClientProvider>,
    ),
  );
  const button = container.querySelector("button")!;
  await act(() => {
    button.click();
    console.log(` after the first click: disabled ${button.disabled}`);
    button.click(); // the same task: no timer or re-render ran in between
  });
  await act(() => sleep(5));
  console.log(` after 5 ms: disabled ${button.disabled}`);
  await act(() => sleep(60));
  console.log(` placeOrder calls: ${api.calls}`);
  await act(() => root.unmount());
  queryClient.clear();
}
await cleanup();
