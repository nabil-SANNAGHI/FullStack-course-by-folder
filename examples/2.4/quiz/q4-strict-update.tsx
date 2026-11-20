// file: examples/2.4/quiz/q4-strict-update.tsx
import { cleanup } from "../dom.ts";
import { act, StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";

let log: string[] = []; // demo only

function StockFeed({ productId }: { productId: string }) {
  useEffect(() => {
    log.push(`subscribe ${productId}`);
    return () => {
      log.push(`unsubscribe ${productId}`);
    };
  }, [productId]);
  return null;
}

const root = createRoot(document.createElement("div"));
await act(() => root.render(<StrictMode><StockFeed productId="mug" /></StrictMode>));
console.log(`mount:  ${log.join(", ")}`);
log = [];
await act(() => root.render(<StrictMode><StockFeed productId="tee" /></StrictMode>));
console.log(`change: ${log.join(", ")}`);
await act(() => root.unmount());
await cleanup();
