// file: examples/2.8/clinic-catch-all.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, Component, useActionState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { createFakeApi, type FakeApi } from "./fake-api.ts";

// A known failure: the server said no, or the network failed. Users can act on it.
class ApiError extends Error {}

async function place(api: FakeApi, customer: string) {
  try {
    return await api.placeOrder("acme-us", { customer, productId: "lamp", quantity: 1 });
  } catch (error) {
    throw new ApiError(String(error));
  }
}

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <p>Checkout is unavailable.</p> : this.props.children;
  }
}

function OrderForm({ api, catchAll }: { api: FakeApi; catchAll: boolean }) {
  const [message, dispatchAction] = useActionState(
    async (_previous: string, formData: FormData) => {
      try {
        const order = await place(api, String(formData.get("customer")));
        const products = await api.getProducts("acme-us");
        // The bug: the confirmation looks up the product under the wrong id.
        const product = products.find((p) => p.id === order.id);
        return `Order ${order.id} placed: ${product!.name}.`;
      } catch (error) {
        if (!catchAll && !(error instanceof ApiError)) throw error; // the fix
        return "Could not place the order. Try again.";
      }
    },
    "",
  );
  return (
    <form action={dispatchAction}>
      <label>Customer <input name="customer" defaultValue="Ada" /></label>
      <button>Place order</button>
      <p>{message}</p>
    </form>
  );
}

for (const catchAll of [true, false]) {
  console.log(catchAll ? "catch every error" : "catch only ApiError");
  const api = createFakeApi({ latencyMs: 50 });
  const container = document.body.appendChild(document.createElement("div"));
  // The error is expected; one line instead of React's long console report.
  const root = createRoot(container, {
    onCaughtError: (error) => console.log(`  (caught: ${String(error)})`),
  });
  await act(() => root.render(
    <Boundary>
      <OrderForm api={api} catchAll={catchAll} />
    </Boundary>,
  ));
  await act(async () => {
    container.querySelector("button")?.click();
    await sleep(200);
  });
  console.log(`  screen: ${container.textContent}`);
  console.log(`  server log: ${api.log.join(", ")}`);
  const ids = (await api.getOrders("acme-us")).map((o) => o.id);
  console.log(`  orders on the server: ${ids.join(" ")}`);
  await act(() => root.unmount());
  container.remove();
}
await cleanup();
