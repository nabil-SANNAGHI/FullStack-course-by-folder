// file: examples/2.11/quiz/q1-names.tsx
import { cleanup } from "../dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe } from "../a11y.ts";

function Controls() {
  return (
    <form aria-label="Order">
      <button type="button" aria-label="Close">Cancel order</button>
      <span id="note-label">Delivery note</span>
      <textarea aria-labelledby="note-label" aria-label="Note" />
      <label>Coupon <input placeholder="SAVE10" /></label>
      <div role="button" tabIndex={0}>Refund</div>
    </form>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<Controls />));
for (const el of container.querySelectorAll("button, textarea, input, div")) {
  console.log(describe(el));
}
await act(() => root.unmount());
await cleanup();
