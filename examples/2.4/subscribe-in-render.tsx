// file: examples/2.4/subscribe-in-render.tsx
import { cleanup } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";

let calls = 0; // demo only: counts how many listeners ran for one event

// Broken: subscribing is a side effect, and here it runs during render.
function StatusLabel({ orderId }: { orderId: string }) {
  window.addEventListener("online", () => {
    calls += 1;
  });
  return <p>Order {orderId}</p>;
}

const root = createRoot(document.createElement("div"));
for (const orderId of ["A-1", "A-2", "A-3"]) {
  await act(() => root.render(<StatusLabel orderId={orderId} />)); // no <StrictMode>
}
window.dispatchEvent(new Event("online"));
console.log(`after 3 renders, one "online" event ran ${calls} listeners`);
await act(() => root.unmount());
calls = 0;
window.dispatchEvent(new Event("online"));
console.log(`after unmount, one "online" event ran ${calls} listeners`);
await cleanup();
