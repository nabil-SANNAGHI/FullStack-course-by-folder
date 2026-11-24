// file: examples/2.8/form-replay.tsx
import { cleanup, sleep } from "./dom.ts";
import { act } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";

function OrderForm() {
  async function placeOrder(formData: FormData) {
    console.log(`action ran for ${String(formData.get("customer"))}`);
  }
  return (
    <form action={placeOrder}>
      <input name="customer" defaultValue="Ada" />
      <button>Place order</button>
    </form>
  );
}

// The server's HTML arrives; happy-dom does not run inline scripts set through
// innerHTML, so we run React's inline script ourselves, as a browser would.
const container = document.body.appendChild(document.createElement("div"));
container.innerHTML = renderToString(<OrderForm />);
const script = container.querySelector("script");
new Function(script?.textContent ?? "")();

container.querySelector("button")?.click(); // before React has loaded
const queued = (document as unknown as { $$reactFormReplay?: unknown[] })
  .$$reactFormReplay;
console.log(`clicked before hydration; queued entries: ${queued?.length ?? 0}`);

const root = await act(() => hydrateRoot(container, <OrderForm />));
await act(() => sleep(50));
await act(() => root.unmount());
await cleanup();
