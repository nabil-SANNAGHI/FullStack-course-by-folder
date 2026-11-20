// file: examples/2.4/quiz/q1-rerun-order.tsx
import { cleanup } from "../dom.ts";
import { act, useEffect } from "react";
import { createRoot } from "react-dom/client";

const log: string[] = []; // demo only

function OrderPanel({ orderId }: { orderId: string }) {
  log.push(`render ${orderId}`);
  useEffect(() => {
    log.push(`setup ${orderId}`);
    return () => {
      log.push(`cleanup ${orderId}`);
    };
  }, [orderId]);
  return <h2>Order {orderId}</h2>;
}

const root = createRoot(document.createElement("div"));
await act(() => root.render(<OrderPanel orderId="A-1" />)); // no <StrictMode>
await act(() => root.render(<OrderPanel orderId="B-2" />));
await act(() => root.render(<OrderPanel orderId="B-2" />));
await act(() => root.unmount());
console.log(log.join(", "));
await cleanup();
