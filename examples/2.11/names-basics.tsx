// file: examples/2.11/names-basics.tsx
import { cleanup } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe } from "./a11y.ts";

function Names() {
  return (
    <form aria-label="Names">
      <label htmlFor="customer">Customer</label>
      <input id="customer" />
      <label>
        E-mail <input type="email" />
      </label>
      <input type="search" aria-label="Search products" />
      <span id="quantity-label">Quantity</span>
      <input type="number" aria-labelledby="quantity-label" />
      <input placeholder="Coupon code" />
      <button type="submit">Place order</button>
      <button type="button" aria-label="Remove Widget">
        <svg aria-hidden="true" width="16" height="16" />
      </button>
    </form>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<Names />));
for (const el of container.querySelectorAll("input, button")) console.log(describe(el));
await act(() => root.unmount());
await cleanup();
